// Swaps a triceps exercise on Today, then again during the workout:
//   node e2e/swap.mjs http://localhost:5173/workout-tracker/ [folder for screenshots]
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
const shot = async (name) => { await page.waitForTimeout(700); if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const closed = () => page.locator('dialog').waitFor({ state: 'detached' });

await page.goto(`${url}#/plan`);
await button('Use the three-day plan').click();
await has('Three-day plan set up');
await page.evaluate(() => { location.hash = '/'; });
await has('Standing kickback');
await shot('80-today');

await button('Swap Standing kickback').click();
await shot('81-swap');
await page.locator('dialog .list-main', { hasText: 'Close-grip press' }).click();
await closed();
await button('Swap Close-grip press').waitFor();
assert.equal(await page.locator('.plan li', { hasText: 'Standing kickback' }).count(), 0);

await page.locator('#pain-before').scrollIntoViewIfNeeded();
const box = await page.locator('#pain-before').boundingBox();
await page.mouse.click(box.x + 22, box.y + 22);
await button('Start workout').click();
await page.waitForURL(/#\/workout/);
await button("I'm warm, start set 1").click();
await button('Exercises in this workout').click();
await button('Swap Close-grip press').click();
await page.locator('dialog .list-main', { hasText: 'Close-grip floor press' }).click();
await button('Swap Close-grip floor press').waitFor();
await shot('82-workout-list');
await page.locator('dialog .list-main', { hasText: 'Close-grip floor press' }).click();
await closed();
await has('Close-grip floor press');
await shot('83-floor-press');
assert.deepEqual(problems, []);
console.log('All swap steps passed');
await browser.close();
