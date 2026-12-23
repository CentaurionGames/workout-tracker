// Stretching from its tab, at iPhone size, with the clock sped up: node e2e/stretch.mjs http://localhost:4173/workout-tracker/ [folder]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const [url, shots] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(6000);
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const button = (name) => page.getByRole('button', { name, exact: true });
const has = (t) => page.getByText(t).first().waitFor();
const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };

await page.clock.install();
await page.goto(url);
await page.getByRole('link', { name: 'Stretch', exact: true }).click();
await has('Hip reset');
await page.clock.runFor(1000);
await shot('stretch-01-tab');

await page.locator('.stretch-tile', { hasText: 'Butterfly' }).click();
await has('Your inner thighs.');
await button('Close').click();
await page.clock.runFor(1000);

await page.getByRole('link', { name: /^Quick one/ }).click();
await button('Start stretching').click();
await has('Get into position');
await shot('stretch-02-ready');

// The clock moves it on: getting ready, holding, then the next one.
await page.clock.runFor(11_000);
await has('Slowly, with your breath');
await button('Pause').click();
await has('Paused');
const left = await page.locator('.flow-n').innerText();
await page.clock.runFor(20_000);
assert.equal(await page.locator('.flow-n').innerText(), left, 'pausing stops the clock');
await button('Carry on').click();
await page.clock.runFor(46_000);
await has('Kneeling hip stretch');
await button("I'm in position").click();
await page.clock.runFor(8000);
await shot('stretch-03-hold');
await page.clock.runFor(33_000);
await has('Second side');
await page.clock.runFor(48_000);
await has('Seated hamstring stretch');
await button('Skip').click();
await button('Skip').click();
await has('All loosened up');
await has("That's 1 day of stretching this week.");
await shot('stretch-04-done');
await button('Done').click();

// Still there after reopening. Skipping everything does not count.
await page.reload();
await page.getByRole('link', { name: 'Stretch', exact: true }).click();
await has("You've stretched on 1 day this week.");
await has('Last done today');
await page.getByRole('link', { name: /^Looser legs/ }).click();
await button('Start stretching').click();
for (let i = 0; i < 7; i++) await button('Skip').click();
await has('Come back to the ones you skipped');
assert.deepEqual(problems, [], 'no errors in the console');
await browser.close();
console.log('Stretch steps passed');
