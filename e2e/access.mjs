// Measures every screen on a phone and a computer: text contrast, touch targets, input text size and names for screen readers.
//   node e2e/access.mjs http://localhost:4173/workout-tracker/ [phone or computer, for just one]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const [url, only] = process.argv.slice(2);
if (only && !['phone', 'computer'].includes(only)) throw new Error('The second word can only be phone or computer');
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { simulate } = await vite.ssrLoadModule('/tests/simulate.ts');
const { toBackup } = await vite.ssrLoadModule('/src/data/backup.ts');
await vite.close();
const year = toBackup(simulate(365, new Date(Date.now() - 4 * 3_600_000).toLocaleDateString('en-CA')));
const browser = await chromium.launch({ channel: 'chrome' });
const problems = new Set();

/** Compares each piece of text with the pixels really behind it, so gradients and see-through layers count. */
async function contrast(page, where) {
  await page.addStyleTag({ content: '.hide-text * { color: transparent !important; -webkit-text-fill-color: transparent !important; } .hide-text svg text { fill: transparent !important; }' });
  const texts = await page.evaluate(() => {
    const open = document.querySelector('dialog[open]');
    const walk = document.createTreeWalker(open ?? document.body, NodeFilter.SHOW_TEXT);
    const found = [];
    // Text sliding under the bottom tabs fades out on purpose.
    const fade = (document.querySelector('.tabs')?.getBoundingClientRect().top ?? Infinity) - 22;
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!n.textContent.trim() || el.closest('.sr, svg[aria-hidden=true], option, script, style, [disabled]')) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (r.width === 0 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth || style.visibility === 'hidden') continue;
      if (!el.closest('.tabs, dialog') && r.bottom > fade && r.top < innerHeight && !el.closest('.stick')) continue;
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      // Covered by something, such as the bottom tabs. The dial's words let touches through, so count those.
      if (top && !top.contains(el) && !el.contains(top) && !el.closest('.dial-text, .chart')) continue;
      // Partly under the message that offers Undo for a few seconds.
      const toast = !el.closest('.toast') && document.querySelector('.toast')?.getBoundingClientRect();
      if (toast && r.right > toast.left && r.left < toast.right && r.bottom > toast.top && r.top < toast.bottom) continue;
      // Cut off by the edge of a sheet that scrolls.
      const sheet = el.closest('.sheet-body')?.getBoundingClientRect();
      if (sheet && (r.top < sheet.top || r.bottom > sheet.bottom)) continue;
      let alpha = 1;
      for (let p = el; p; p = p.parentElement) alpha *= Number(getComputedStyle(p).opacity);
      if (alpha === 0) continue;
      const size = parseFloat(style.fontSize);
      found.push({
        text: n.textContent.trim().slice(0, 40), x: r.x, y: r.y, w: r.width, h: r.height, alpha,
        color: el.closest('svg') ? style.fill : style.color, big: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 600),
      });
    }
    document.documentElement.classList.add('hide-text');
    return found;
  });
  const image = (await page.screenshot()).toString('base64');
  const bad = await page.evaluate(async ({ texts, image }) => {
    document.documentElement.classList.remove('hide-text');
    const img = new Image();
    img.src = `data:image/png;base64,${image}`;
    await img.decode();
    const canvas = new OffscreenCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const light = ([r, g, b]) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    return texts.flatMap((t) => {
      const [r, g, b, a = 1] = t.color.match(/[\d.]+/g).map(Number);
      const ratios = [];
      for (const fx of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const fy of [0.2, 0.5, 0.8]) {
        const back = ctx.getImageData(Math.floor(t.x + t.w * fx), Math.floor(t.y + t.h * fy), 1, 1).data;
        const mix = [r, g, b].map((v, i) => v * a * t.alpha + back[i] * (1 - a * t.alpha));
        const [hi, lo] = [light(mix), light(back)].sort((p, q) => q - p);
        ratios.push((hi + 0.05) / (lo + 0.05));
      }
      // The middle of the worst few, so one stray pixel such as a border does not count.
      const worst = ratios.sort((p, q) => p - q)[2];
      return worst < 4.5 ? [`${worst.toFixed(2)}:1${t.big ? ' (large)' : ''} "${t.text}"`] : [];
    });
  }, { texts, image });
  for (const b of bad) problems.add(`${where}: contrast ${b}`);
}

async function controls(page, where, touch) {
  const bad = await page.evaluate((touch) => {
    const out = [];
    const root = document.querySelector('dialog[open]') ?? document;
    for (const el of root.querySelectorAll('a, button, input, select, textarea, summary, [role=button]')) {
      const style = getComputedStyle(el);
      const r = (el.closest('label') ?? el).getBoundingClientRect();
      if (r.width === 0 || style.visibility === 'hidden') continue;
      const name = el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent.trim();
      const what = `${el.tagName.toLowerCase()} "${(name || el.className).slice(0, 40)}"`;
      if (!name) out.push(`no name for ${what}`);
      if (Math.round(r.height) < 44 || Math.round(r.width) < 44) out.push(`${Math.round(r.width)} × ${Math.round(r.height)} px target, ${what}`);
      if (touch && el.matches('input:not([type=checkbox], [type=range]), select, textarea') && parseFloat(style.fontSize) < 16) out.push(`small text in ${what}`);
    }
    // Nothing may lie on top of something to tap, such as a picture that reaches out of its own place.
    const scrolls = [...document.querySelectorAll('*')].filter((e) => e.scrollTop > 0).map((e) => [e, e.scrollTop]);
    for (const el of root.querySelectorAll('a, button, input, select, textarea, summary, [role=button]')) {
      if (el.disabled || el.closest('.sr') || el.matches('.box-tap') || !el.checkVisibility({ contentVisibilityAuto: true })) continue;
      const target = el.closest('label') ?? el;
      if (target.getBoundingClientRect().width === 0 || getComputedStyle(el).visibility === 'hidden') continue;
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = target.getBoundingClientRect();
      const over = [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]].flatMap(([x, y]) => {
        const [px, py] = [r.left + r.width * x, r.top + r.height * y];
        if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) return [];
        const top = document.elementFromPoint(px, py);
        // A button of its own on top, such as Swap on a row, is meant to be there.
        return !top || target.contains(top) || top.closest('a, button, label, .toast, .tabs, .entrance') ? [] : [top];
      });
      if (over.length) out.push(`"${(el.getAttribute('aria-label') || el.textContent.trim() || `${el.type} ${el.id} ${el.className} in ${el.parentElement.className}`).slice(0, 60)}" is covered by ${over[0].tagName.toLowerCase()}.${over[0].className} in ${over.length} of 5 places`);
    }
    for (const [e, top] of scrolls) e.scrollTop = top;
    if (!scrolls.length) scrollTo(0, 0);
    if (document.querySelectorAll('main').length !== 1) out.push('needs one main area');
    if (document.querySelectorAll('main h1').length !== 1) out.push('needs one main heading');
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    if (new Set(ids).size !== ids.length) out.push('an id is used twice');
    for (const svg of document.querySelectorAll('svg:not([aria-hidden=true])')) if (!svg.getAttribute('aria-label')) out.push('a picture has no description');
    return out;
  }, touch);
  for (const b of bad) problems.add(`${where}: ${b}`);
}

for (const [device, viewport, touch] of [['phone', { width: 390, height: 844 }, true], ['computer', { width: 1440, height: 900 }, false]].filter(([d]) => !only || d === only)) {
  const context = await browser.newContext({ viewport, hasTouch: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const button = (name) => page.getByRole('button', { name });
  const open = async (path) => { await page.evaluate((p) => { location.hash = `/${p}`; }, path); await page.waitForTimeout(200); };
  const check = async (name) => {
    await page.waitForTimeout(150);
    const where = `${device}, ${name}`;
    const still = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    if (still > 0) problems.add(`${where}: ${still} animations with reduced motion on`);
    await controls(page, where, touch);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const inSheet = await page.locator('dialog[open]').count();
    for (let y = 0; y === 0 || (!inSheet && y < height - viewport.height / 2); y += viewport.height - 160) {
      await page.evaluate((to) => scrollTo(0, to), y);
      await contrast(page, where);
    }
  };
  const setPain = async (id, score) => {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    const box = await page.locator(`#${id}`).boundingBox();
    await page.mouse.click(box.x + 22 + ((box.width - 44) * score) / 10, box.y + 22);
  };
  await page.goto(url);
  await page.locator('#pain-before').waitFor();
  await check('today');
  for (const path of ['progress', 'history', 'exercises', 'exercise/curl']) { await open(path); await check(`${path}, nothing logged`); }
  for (const path of ['stretch', 'stretch/hips', 'stretch/butterfly']) { await open(path); await check(path); }
  await open('boxing');
  await check('boxing');
  await button('1, the jab').click();
  await check('how to jab');
  await page.keyboard.press('Escape');
  await setPain('pain-boxing', 1);
  await button('Start, then gloves on').click();
  await check('before the first round');
  await button('Got it, start').click();
  await check('gloves on');
  const tap = async () => { await page.waitForTimeout(950); await page.mouse.click(viewport.width / 3, viewport.height * 0.7); };
  await tap();
  await check('boxing warm-up');
  for (const [skip, name] of [['Skip the warm-up', 'boxing rest'], ['Skip the rest', 'boxing round']]) {
    await tap();
    await check(`paused before ${name}`);
    await button(skip).click();
    await check(name);
  }
  await tap();
  await button('End here').click();
  await open('stretch/butterfly');
  await button('Start stretching').click();
  await check('stretching');
  await button('Skip').click();
  await check('stretching, done');
  await open('');
  await setPain('pain-before', 7);
  await check('today, pain 7');
  await setPain('pain-before', 5);
  await check('today, pain 5');
  await button('Start workout').click();
  await check('warm-up');
  await button("I'm warm, start set 1").click();
  await check('workout');
  await button('Finish set 1').click();
  await check('resting');
  await button('Exercises in this workout').click();
  await check('exercise list');
  await page.keyboard.press('Escape');
  await button('How to').click();
  await check('how to');
  await page.keyboard.press('Escape');
  await open('');
  await check('today, under way');
  await button('End it here').click();
  await check('end workout');
  await setPain('pain-after', 2);
  await button('End workout').click();
  await check('finish');
  await button('Done').click();
  await open('settings/data');
  await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(year) });
  await check('restore');
  await button('Replace and restore').click();
  await check('settings');
  await page.locator('summary').click();
  await check('leg extension');
  await open('');
  await check('today, first time back');
  await button('See my collection').click();
  await check('collection');
  await button(/^Open/).first().click();
  await button('Done').waitFor();
  await page.waitForTimeout(700);
  await check('opened');
  await button('Done').click();
  await open('collection/looks');
  await check('looks');
  for (const path of ['', 'progress', 'exercise/flat-press', 'exercise/ab-roller', 'history', 'plan', 'plan/A']) { await open(path); await check(path || 'today, a year in'); }
  await button(/^Flat press/).click();
  await check('edit exercise');
  await page.keyboard.press('Escape');
  await open('history');
  await (touch ? page.locator('.session-row') : page.locator('.history-list a')).nth(2).click();
  await check('one session');
  await button('Edit details').click();
  await check('edit details');
  await page.keyboard.press('Escape');
  // The same main screens in the only light theme.
  await open('collection/looks');
  await button(/^Paper/).click();
  await button('Save').click();
  for (const path of ['', 'boxing', 'pushups', 'stretch', 'stretch/hips', 'progress', 'exercise/flat-press', 'history', 'settings', 'collection', 'collection/looks']) { await open(path); await check(`${path || 'today'}, light`); }
  await open('');
  await setPain('pain-before', 1);
  await button('Start workout').click();
  // The made-up year trains on Mondays, Wednesdays and Fridays, so on those days a workout is already done today.
  const anyway = button('Start anyway');
  await anyway.or(button(/Skip warm/)).first().waitFor();
  if (await anyway.count()) await anyway.click();
  await button(/Skip warm/).click();
  await check('workout, light');
  await button('Finish set 1').click();
  await check('resting, light');
  await context.close();
}
await browser.close();
if (problems.size > 0) {
  console.log([...problems].join('\n'));
  process.exit(1);
}
console.log('No accessibility problems found');
