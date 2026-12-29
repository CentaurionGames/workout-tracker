// Edits the plan, trains with it, and checks the Progress rows open with no data:
//   node e2e/plan.mjs http://localhost:5173/workout-tracker/ [folder for screenshots]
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
const shot = async (name, full = true) => { await page.waitForTimeout(700); if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: full }); };
const open = (path) => page.evaluate((p) => { location.hash = `/${p}`; }, path);

const setPain = async (id, score) => {
  const box = await page.locator(`#${id}`).boundingBox();
  await page.mouse.click(box.x + 22 + ((box.width - 44) * score) / 10, box.y + 22);
};

// The arrow itself, not just the name.
await page.goto(`${url}#/progress`);
const arrow = page.locator('.list li').first().locator('svg').last();
await arrow.scrollIntoViewIfNeeded();
const at = await arrow.boundingBox();
await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
await has('Next time');
assert.match(page.url(), /#\/exercise\//);
await shot('30-exercise-empty');

await open('settings');
await page.getByText('Edit workouts').click();
await has('Training days');
await shot('31-plan');
await button('Tuesday').click();
await has('Training days changed');
assert.equal(await button('Tuesday').getAttribute('aria-pressed'), 'true');
await button('Undo').click();
await page.waitForFunction(() => document.querySelector('[aria-label=Tuesday]').getAttribute('aria-pressed') === 'false');

// Change a workout: rename, reorder, edit, remove.
await page.getByRole('link', { name: /^Workout A/ }).click();
await page.getByLabel('Name').fill('Push day');
await page.getByLabel('Name').press('Enter');
await has('Workout renamed');
await button('Move One-arm row up').click();
assert.match(await page.locator('.list li').first().innerText(), /One-arm row/);
await shot('32-workout');
await page.locator('.list li').first().locator('.list-main').click();
await page.getByLabel('Sets').selectOption({ label: '1' });
await shot('33-exercise', false);
await button('Save').click();
await has('One-arm row changed');
for (const n of ['Glute bridge', 'Seated lateral raise', 'Ab roller']) {
  await page.locator('.list li .list-main', { hasText: n }).click();
  await button('Remove from Push day').click();
  await has(`${n} removed`);
  await page.locator('dialog').waitFor({ state: 'detached' });
}

// Add one that comes with the app, then one of my own.
await button('Add an exercise').click();
await shot('34-add', false);
await page.locator('dialog .list li', { hasText: 'Medicine ball twist' }).locator('.list-main').click();
await has('Medicine ball twist added');
await button('Add an exercise').click();
await button('Make your own').click();
await page.getByLabel('Name').last().fill('Face pull');
await page.getByLabel('Main area').selectOption({ label: 'Shoulders' });
await page.getByLabel('Sets').selectOption({ label: '1' });
await page.getByLabel('Notes for How to').fill('Pull to your forehead.');
await page.getByLabel('YouTube link').fill('nonsense');
await has("doesn't look like a YouTube link");
assert.equal(await button('Add exercise').isDisabled(), true);
await page.getByLabel('YouTube link').fill('');
await page.getByLabel('YouTube link').scrollIntoViewIfNeeded();
await shot('35-own', false);
await button('Add exercise').click();
await has('Face pull added');
await shot('36-edited');

// It carries through to the rest of the app and survives a reload.
await page.waitForTimeout(400);
await page.reload();
await open('exercises');
await has('Face pull');
await open('');
await has('Push day');
await shot('37-today');
await setPain('pain-before', 0);
await page.getByRole('button', { name: /^Start/ }).click();
await page.waitForURL(/#\/workout/);
await shot('38-warm-up', false);
await open('plan');
await has('You have a workout under way');
assert.deepEqual(problems, []);
console.log('All plan steps passed');
await browser.close();
