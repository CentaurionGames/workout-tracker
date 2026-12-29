// A whole boxing workout with the gloves on, at iPhone size: node e2e/boxing.mjs http://localhost:4173/workout-tracker/ [folder]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const url = process.argv[2];
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 });
page.setDefaultTimeout(6000);
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
// The voice is replaced with a list of what it would have said.
await page.addInitScript(() => { window.said = []; speechSynthesis.speak = (u) => window.said.push(u.text); });
await page.clock.install({ time: new Date('2026-03-02T09:00:00') });
const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, animations: 'disabled' }); };
const on = async (seconds) => { await page.clock.runFor(seconds * 1000); };
const button = (name) => page.getByRole('button', { name, exact: true });
const text = (s) => page.getByText(s, { exact: true }).first();
// The keys count as setting it even when it already shows that number.
const setPain = async (n) => { const bar = page.locator('#pain-boxing'); await bar.focus(); await bar.press('Home'); for (let i = 0; i < n; i++) await bar.press('ArrowRight'); };
const fits = async () => assert.equal(await page.evaluate(() => {
  const box = document.querySelector('.box');
  const out = [...box.querySelectorAll('.box-time, .box-name, .glove, .box-combo, .box-cue, .box-hint')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1; });
  return box.scrollHeight > innerHeight + 1 ? 'scrolls' : out.map((e) => e.className).join();
}), '');

await page.goto(`${url}#/boxing`);
await on(1);
await shot('boxing-01-setup');
assert(await page.getByRole('button', { name: 'Set your pain score to start' }).isDisabled());
await setPain(0);
await on(1);
await page.getByText('Set-up and sounds', { exact: true }).click();
assert.equal(await page.getByRole('checkbox', { name: 'Voice' }).isChecked(), false, 'the voice starts off');
for (const name of ['Round bell', 'Ten-second warning', 'Beeps']) assert(await page.getByRole('checkbox', { name }).isChecked(), name);
await page.getByRole('checkbox', { name: 'Voice' }).check();
await button('Start, then gloves on').click();
await on(1);
await button('Got it, start').click(); // Only before the first one ever.
await on(2);
await text('Gloves on').waitFor();
await fits();
await shot('boxing-02-gloves');
await on(89);
await text('Shoulder rolls').waitFor();
await fits();
await shot('boxing-03-warm-up');
await on(122);
await text('Get ready').waitFor();
await on(12);
await text('Round 1 of 4').waitFor().catch(() => page.getByRole('heading', { name: 'Round 1 of 4' }).waitFor());
await fits();
await shot('boxing-04-round');
const said = await page.evaluate(() => window.said);
assert(said.includes('one'), `the jab is called out: ${said.join(' / ')}`);
await page.setViewportSize({ width: 844, height: 390 });
await on(1);
await fits();
await shot('boxing-05-on-its-side');
await page.setViewportSize({ width: 390, height: 844 });

// A knock on the glass pauses it, wherever it lands, and the second knock straight after is ignored.
await page.mouse.click(40, 700);
await on(0.2);
await page.getByText('Paused').waitFor();
await shot('boxing-06-paused');
const left = await page.locator('.box-time').textContent();
await on(30);
assert.equal(await page.locator('.box-time').textContent(), left, 'the clock stops');
await button('Carry on').last().click();
await on(62);
await page.getByRole('heading', { name: 'Rest' }).waitFor();
await fits();
await shot('boxing-07-rest');
// The rest of the rounds run by themselves, and the last ends in the cool-down.
await on(60 * 6 + 5);
await page.getByRole('heading', { name: 'Shake it out' }).waitFor();
await on(80);
await text('Every round done').waitFor();
await text('+20 XP').waitFor();
assert(await page.evaluate(() => { const b = document.querySelector('.box'); return b.scrollHeight <= b.clientHeight + 1; }), 'the end fits on one screen');
await shot('boxing-08-done');
await button('Done').click();
await on(1);
await text('4 of 4 rounds').waitFor();
await shot('boxing-09-history');
await page.reload();
await on(1);
await text('4 of 4 rounds').waitFor();

await page.locator('#setup:not([open]) summary').click({ timeout: 800 }).catch(() => {});
await page.getByRole('checkbox', { name: 'Voice' }).uncheck();
await page.evaluate(() => { window.said = []; });
// Leaving part-way keeps the rounds that were finished, and a sore day is seated.
await setPain(5);
await on(1);
await text('Seated today, so your feet get the day off.').waitFor();
await button('Start, then gloves on').click();
await on(1);
await page.mouse.click(200, 300);
await on(1);
await text('Shoulder rolls').waitFor();
await on(1);
for (const name of ['Skip the warm-up', 'Skip the rest']) { await page.mouse.click(200, 300); await on(1); await button(name).click(); await on(1); }
await shot('boxing-10-seated');
await on(62);
await page.mouse.click(200, 300);
await on(1);
await button('End here').click();
await on(1);
await text('1 round done').waitFor();
await button('Done').click();
await on(1);
await text('1 of 4 rounds').waitFor();
assert.deepEqual(await page.evaluate(() => window.said), [], 'nothing is said with the voice off');
await setPain(8);
await on(1);
assert.equal(await page.getByRole('button', { name: /Start, then/ }).count(), 0, 'no boxing on a rest day');

// A rank reached by boxing gets its moment there and then, and only once.
await page.goto(`${url}#/settings/data`);
await on(1);
const [saved] = await Promise.all([page.waitForEvent('download'), button('Save a backup').click()]);
const file = JSON.parse(readFileSync(await saved.path(), 'utf8'));
const past = (i) => new Date(Date.UTC(2025, 11, 1 + i));
// 31 days at 60 XP and one at 15 make 1,875, which is one round short of level 5.
file.boxing = Array.from({ length: 32 }, (_, i) => ({ ...file.boxing[0], id: `old${i}`, rounds: 12, done: 12, workSeconds: 720, localDate: past(i).toISOString().slice(0, 10), startedAt: past(i).getTime() }));
file.settings.found = {}; file.settings.seen = {};
file.boxing.at(-1).workSeconds = 180;
await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
await on(1);
await button('Replace and restore').click();
await on(1);
const box = async () => {
  await page.goto(`${url}#/boxing`);
  await on(1);
  await setPain(0);
  await on(1);
  await page.getByRole('button', { name: /^Start, then/ }).click();
  await on(1);
  if (await button('Got it, start').count()) { await button('Got it, start').click(); await on(1); }
  await page.mouse.click(200, 300);
  await on(2);
  for (const name of ['Skip the warm-up', 'Skip the rest']) { await page.mouse.click(200, 300); await on(1); await button(name).click(); await on(1); }
  await on(125);
  await page.mouse.click(200, 300);
  await on(1);
  await button('End here').click();
  await on(0.5);
};
await box();
await page.locator('dialog.cover.rank').waitFor();
await on(5);
await page.locator('dialog.cover').waitFor({ state: 'detached' });
await shot('boxing-11-rank');
await page.getByText(/You reached/).waitFor();
await button('Done').click();
await on(1);
await box();
assert.equal(await page.locator('dialog.cover').count(), 0, 'the moment only plays once');

assert.deepEqual(problems, []);
await browser.close();
console.log('Boxing works: set up, gloves on, rounds, pause, both ways up, history');
