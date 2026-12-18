// Pushups from the Today card, at iPhone size: node e2e/pushups.mjs http://localhost:4173/workout-tracker/ [folder]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const [url, shots] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const shot = (name) => shots && page.screenshot({ path: `${shots}/${name}.png` });
const button = (name, exact = false) => page.getByRole('button', { name, exact });
const text = () => page.locator('body').innerText();
const has = async (t) => {
  for (let i = 0; i < 20 && !(await text()).includes(t); i++) await page.waitForTimeout(100);
  assert.ok((await text()).includes(t), `expected "${t}" in:\n${await text()}`);
};
const card = page.getByRole('region', { name: 'Pushups' });

await page.goto(url);
await has('Workout A');
await card.scrollIntoViewIfNeeded();
assert.ok((await card.innerText()).includes('Log your first set'));
assert.ok((await card.innerText()).includes('0 / 30 this week'));
await page.waitForTimeout(500);
await shot('pushups-01-card');

await page.getByRole('link', { name: 'Log pushups' }).click();
await has('Hands on the bench');
await shot('pushups-02-page');
for (let i = 0; i < 2; i++) await button('One more').click();
await button('Log 12 pushups').click();
await has('12 pushups logged');
await has('Best set 12. Try for 13');
await has('12 / 30 this week');

// A mistake can be taken back.
await button('Log 12 pushups').click();
await has('24 today');
await page.getByRole('status').getByRole('button', { name: 'Undo' }).click();
await has('12 today');

// Another version keeps its own best.
await page.getByLabel('Version').selectOption('floor');
await has('First set of hands on the floor');
await button('One fewer').click();
await button('Log 9 pushups').click();
await has('Best set 9. Try for 10');
await has('21 / 30 this week');
await has('10 in one set');
await page.waitForTimeout(400);
await shot('pushups-03-logged');

// It is all still there after reopening, and Today shows the version used last.
await page.reload();
await has('21 today');
await page.getByRole('link', { name: 'Back to Today' }).click();
await card.scrollIntoViewIfNeeded();
assert.ok((await card.innerText()).includes('Best set 9. Try for 10'));
assert.ok((await card.innerText()).includes('Hands on the floor'));
await shot('pushups-04-card-after');

assert.deepEqual(problems, [], 'no errors in the console');
await browser.close();
console.log('Pushup steps passed');
