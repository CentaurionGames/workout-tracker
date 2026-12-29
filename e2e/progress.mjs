// Restores a made-up year of training, then checks progress, history, editing and export:
//   node e2e/progress.mjs http://localhost:5173/workout-tracker/ [folder for screenshots]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, shots] = process.argv.slice(2);
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { simulate } = await vite.ssrLoadModule('/tests/simulate.ts');
const { toBackup } = await vite.ssrLoadModule('/src/data/backup.ts');
await vite.close();
const folder = mkdtempSync(join(tmpdir(), 'workouts-'));
const file = join(folder, 'made-up.json');
const today = new Date(Date.now() - 4 * 3_600_000).toLocaleDateString('en-CA'); // The app's day starts at 4 am.
writeFileSync(file, toBackup(simulate(365, today)));

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const button = (name) => page.getByRole('button', { name });
const has = (t) => page.getByText(t).first().waitFor({ timeout: 4000 });
const shot = async (name, full = true) => { await page.waitForTimeout(700); if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: full }); };
const open = (path) => page.evaluate((p) => { location.hash = `/${p}`; }, path);

await page.goto(`${url}#/progress`);
await has('Nothing logged yet');
await shot('20-empty');
await open('settings/data');
await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
await has("That file isn't a backup from this app.");
await page.locator('input[type=file]').setInputFiles(file);
await has('Restore this backup?');
await shot('21-restore', false);
await page.getByRole('button', { name: 'Restore', exact: true }).click();
await has('Backup restored');

await open('progress');
await has('Sessions a week');
await shot('22-overview');
for (const [i, id] of ['flat-press', 'glute-bridge', 'ab-roller', 'med-ball-twist'].entries()) {
  await open(`exercise/${id}`);
  await has('Every session');
  await shot(`23-${i}-${id}`);
}
await open('exercise/flat-press');
const chart = await page.locator('.chart svg').first().boundingBox();
await page.mouse.move(chart.x + 60, chart.y + 100);
await page.locator('.chart-tip').waitFor();
await shot('24-tip', false);

// Choose the next session, then go back to the app's suggestion.
await button('Change next time').click();
await page.getByLabel('Weight').selectOption({ label: '5 kg' });
await button('Save').click();
await has('Your choice.');
await button('Change next time').click();
await button("Use the app's suggestion").click();
await page.getByText('Your choice.').waitFor({ state: 'detached' });

// History, filters and one session.
await open('history');
const count = async () => Number((await page.getByRole('status').first().innerText()).split(' ')[0]);
await page.locator('.session-row').first().waitFor();
const all = await count();
await shot('25-history', false);
await button('Filter').click();
await page.getByLabel('Workout').selectOption('A');
assert.ok((await count()) < all);
await page.getByLabel('Exercise').selectOption('flat-press');
await page.getByLabel('From').fill(`${Number(today.slice(0, 4))}-06-01`);
await shot('26-filtered', false);
await button('Clear filters').click();
assert.equal(await count(), all);
await page.locator('.session-row', { hasText: 'Workout' }).first().click();
await has('Tap a set to change it');
await shot('27-session');
await button(/set 1, /).first().click();
await shot('28-edit', false);
await button('One rep more').click();
await button('Save set').click();
await has('Set changed');
await button('Undo').click();
await button('Edit details').click();
await page.getByLabel('Pain after').selectOption('3');
await button('Save').click();
await has('Session changed');
await page.waitForTimeout(500);
await button('Delete session').click();
await has('Session deleted');
assert.equal(await count(), all - 1);
await button('Undo').click();
await page.waitForTimeout(200);
assert.equal(await count(), all);

// Exports, then a round trip: the saved backup must match what is in the app.
await open('settings/data');
const save = async (name) => {
  const [d] = await Promise.all([page.waitForEvent('download'), button(name).click()]);
  return readFileSync(await d.path(), 'utf8');
};
const csv = await save('Export spreadsheet');
assert.ok(csv.startsWith('date,workout,exercise,set,weight_kg,reps'));
const first = JSON.parse(await save('Save a backup'));
await open('');
await page.waitForTimeout(300);
const later = (p) => p.getByRole('button', { name: 'Later' }).click({ timeout: 3000 }).catch(() => {});
await later(page);
const level = await page.locator('.badge').innerText();
const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
const clean = await other.newPage();
await clean.goto(`${url}#/settings/data`);
await clean.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(first)) });
await clean.getByRole('button', { name: 'Restore', exact: true }).click();
await clean.getByText('Backup restored').waitFor();
await clean.waitForTimeout(500);
await clean.goto(url);
await clean.reload();
await later(clean);
await clean.locator('.badge').waitFor();
assert.equal(await clean.locator('.badge').innerText(), level);
console.log('rows in spreadsheet:', csv.trim().split('\n').length - 1, 'sessions:', first.sessions.length);
assert.deepEqual(problems, [], 'no errors in the console');
await browser.close();
console.log('All progress steps passed');
