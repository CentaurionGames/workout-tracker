// Checks the layout and keys used on a tablet or computer:
//   node e2e/desktop.mjs http://localhost:4173/workout-tracker/ [folder for screenshots]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const [url, shots] = process.argv.slice(2);
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { simulate } = await vite.ssrLoadModule('/tests/simulate.ts');
const { toBackup } = await vite.ssrLoadModule('/src/data/backup.ts');
await vite.close();
const today = new Date(Date.now() - 4 * 3_600_000).toLocaleDateString('en-CA'); // The app's day starts at 4 am.
const year = toBackup(simulate(365, today));

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 820 }, acceptDownloads: true });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const button = (name, exact = false) => page.getByRole('button', { name, exact });
const has = (t) => page.getByText(t).first().waitFor({ timeout: 4000 });
const pause = (ms) => page.waitForTimeout(ms);
// Makes the window as tall as the page. Chrome's own full-page capture briefly changes the width, which replays animations.
const shot = async (name) => {
  if (!shots) return;
  const size = page.viewportSize();
  const height = await page.evaluate(() => Math.max(innerHeight, document.querySelector('main').scrollHeight));
  await page.setViewportSize({ width: size.width, height });
  await pause(700);
  await page.screenshot({ path: `${shots}/${name}.png` });
  await page.setViewportSize(size);
};
const open = (path) => page.evaluate((p) => { location.hash = `/${p}`; }, path);
const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k); };
const setPain = async (id, score) => {
  const box = await page.locator(`#${id}`).boundingBox();
  await page.mouse.click(box.x + 22 + ((box.width - 44) * score) / 10, box.y + 22);
};
const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

// Nothing logged yet.
await page.goto(url);
await has('Workout A');
await shot('40-today-new');
const menu = page.getByRole('navigation', { name: 'Main' });
assert.deepEqual(await menu.getByRole('link').allInnerTexts(), ['Today', 'Boxing', 'Stretch', 'Progress', 'Exercises', 'History', 'Pushups', 'Settings']);
for (const name of ['Progress', 'History', 'Exercises', 'Boxing', 'Settings']) {
  await menu.getByRole('link', { name }).click();
  await page.getByRole('heading', { name, level: 1 }).waitFor();
  assert.equal(await menu.locator('[aria-current]').innerText(), name);
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1', 'the new page is read out');
  await shot(`41-${name.toLowerCase()}-new`);
}

// A whole exercise with the keyboard alone.
await open('');
await setPain('pain-before', 0);
await button('Start workout').click();
await button("I'm warm, start set 1").click();
const kg = page.locator('.dial-n');
const reps = page.locator('.reps .rolling');
await press('ArrowUp', 'ArrowUp', 'ArrowDown');
assert.equal(await reps.innerText(), '9');
await press('Shift+ArrowUp');
assert.equal(await kg.innerText(), '16');
await press('Shift+ArrowDown');
assert.equal(await kg.innerText(), '13.5');
await shot('42-workout');
await button('One rep more').click();
assert.equal(await reps.innerText(), '10');
await press('Enter');
await button('Correct set 1, 10 reps').waitFor();
assert.equal(await page.locator('.pill.done').count(), 1, 'Enter finishes the set, even straight after clicking a button');
await has('Sit and rest');
await shot('43-resting');
await press('Enter');
await button('Finish set 2').waitFor();
await press('Enter', 'Enter', 'Enter');
await has('One-arm row');
await button('Exercises in this workout').click();
await shot('44-list');
await press('Enter'); // Presses the button in the sheet, not Finish.
await press('Escape');
await pause(400);
await open('');
await shot('45-under-way');
await button('End it here').click();
await setPain('pain-after', 1);
await button('End workout').click();
await shot('46-finish');
await button('Done').click();

// A made-up year, then history edited in the table.
await open('settings/data');
await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(year) });
await button('Replace and restore').click();
await has('Backup restored');
await shot('47-settings');
await open('');
await shot('48-first');
await button('Later').click();
await shot('48-today');
for (const path of ['progress', 'exercise/flat-press', 'exercises', 'plan', 'plan/A']) { await open(path); await shot(`49-${path.replace('/', '-')}`); }
await open('history');
const table = page.getByRole('table');
await table.waitFor();
await shot('50-history');
const cell = table.getByRole('textbox').first();
const before = await cell.inputValue();
const next = String(Number(before) + 1);
await cell.fill(next);
await press('Enter');
await has('Set changed');
assert.equal(await cell.inputValue(), next);
await press('Control+z');
await page.waitForFunction((v) => document.querySelector('input.cell').value === v, before);
await cell.fill('x');
await press('Tab');
assert.equal(await cell.inputValue(), before, 'anything but a number is put back');
await cell.fill('');
await press('Tab');
await has('Set deleted');
assert.equal(await cell.inputValue(), '');
await button('Undo').click();
assert.equal(await cell.inputValue(), before);
await cell.fill('3');
await press('Escape');
assert.equal(await cell.inputValue(), before);
const weight = table.getByRole('combobox').first();
const was = await weight.inputValue();
await weight.selectOption({ index: Number(was) === 0 ? 1 : 0 });
await has(' changed');
await button('Undo').click();
assert.equal(await weight.inputValue(), was);
const second = table.locator('.pick').nth(1);
await second.click();
assert.equal(await page.locator('.recent h2').innerText(), await second.innerText());

// Choosing, filtering and deleting sessions.
const sessions = page.getByRole('list', { name: 'Sessions' }).getByRole('link');
await sessions.nth(3).click();
await page.waitForFunction(() => document.querySelectorAll('.history-list a')[3].getAttribute('aria-current') === 'true');
await page.locator('.filters').getByLabel('Exercise').selectOption('incline-press');
// In the table, not the filter: a closed dropdown's <option> counts as hidden in some browsers (Chrome on Windows).
await table.getByText('Incline press').first().waitFor({ timeout: 4000 });
await button('Clear filters').click();
const count = async () => Number((await page.locator('.found span').innerText()).split(' ')[0]);
const all = await count();
await button('Delete session').click();
await has('Session deleted');
assert.equal(await count(), all - 1);
await button('Undo').click();
await pause(200);
assert.equal(await count(), all);
const [file] = await Promise.all([page.waitForEvent('download'), button('Export spreadsheet').click()]);
assert.match(file.suggestedFilename(), /\.csv$/);

// Every page at each width, with no sideways scrolling.
for (const [width, height] of [[700, 900], [844, 390], [1024, 768], [1280, 720], [1920, 1080], [699, 900], [320, 640]]) {
  await page.setViewportSize({ width, height });
  for (const path of ['', 'progress', 'exercise/flat-press', 'history', 'exercises', 'settings', 'plan', 'plan/A']) {
    await open(path);
    await pause(120);
    assert.ok((await sideways()) <= 0, `${path || 'today'} scrolls sideways at ${width}`);
    assert.equal(await page.locator('.side').count(), width >= 700 ? 1 : 0);
    if (['', 'history', 'exercise/flat-press'].includes(path) && width !== 699) await shot(`60-${width}-${path.replace('/', '-') || 'today'}`);
  }
}
for (const [width, height] of [[1280, 720], [844, 390], [768, 1024], [1920, 1080]]) {
  await page.setViewportSize({ width, height });
  await open('');
  await pause(200);
  if (await button('Start workout').count() + await button('Set your pain score').count() > 0) {
    await setPain('pain-before', 0);
    await button('Start workout').click();
    const anyway = button('Start anyway');
    await pause(300);
    if (await anyway.count()) await anyway.click();
    await button("I'm warm, start set 1").click();
  } else if (await button('Continue workout').count()) await button('Continue workout').click();
  else { await button("I don't remember").click(); continue; }
  await pause(200);
  assert.ok((await sideways()) <= 0, `workout scrolls sideways at ${width}`);
  const finish = await button('Finish set 1').boundingBox();
  assert.ok(finish.y + finish.height <= height, `Finish is off screen at ${width} × ${height}`);
  if (shots) await page.screenshot({ path: `${shots}/62-${width}-first-view.png` });
  await shot(`61-${width}-workout`);
}
assert.deepEqual(problems, [], 'no errors in the console');
await browser.close();
console.log('All desktop steps passed');
