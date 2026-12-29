// Runs a whole workout in a real browser at iPhone size. Start the app first, then:
//   node e2e/workout.mjs http://localhost:5173/workout-tracker/ [folder for screenshots]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const [url, shots] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
const page = await context.newPage();
const problems = [];
const youtube = [];
page.on('pageerror', (e) => problems.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
context.on('request', (r) => { if (/youtube|ytimg|googlevideo/.test(r.url())) youtube.push(r.url()); });
const shot = (name) => shots && page.screenshot({ path: `${shots}/${name}.png` });
const button = (name, exact = false) => page.getByRole('button', { name, exact });
const text = () => page.locator('body').innerText();
const has = async (t) => {
  for (let i = 0; i < 20 && !(await text()).includes(t); i++) await page.waitForTimeout(100);
  assert.ok((await text()).includes(t), `expected "${t}" in:\n${await text()}`);
};
const setPain = async (id, score) => {
  const box = await page.locator(`#${id}`).boundingBox();
  await page.mouse.click(box.x + 22 + ((box.width - 44) * score) / 10, box.y + 22);
};
const pause = (ms) => page.waitForTimeout(ms);

await page.goto(url);
await has('Workout A');
await pause(900);
await shot('01-today');

// Pain scores.
await setPain('pain-before', 7);
await has('Best to rest today');
assert.equal(await button('Start workout').count(), 0);
await setPain('pain-before', 5);
await has('Leg work is off today');
await button('Swap for chest-supported row').click();
await shot('02-pain-5');
await setPain('pain-before', 0);
await has('Good to go');
await button('Start workout').click();

// Warm-up, then the dial.
await has('Warm up first');
await shot('03-warm-up');
for (const [name, step] of [['Arm circles', 'Draw small circles forwards'], ['One easy set', 'Watch for']]) {
  await button(name).first().click();
  await has(step);
  await pause(500);
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await pause(500);
}
await button("I'm warm, start set 1").click();
await has('Aim for 8 reps');
await pause(600);
await shot('04-set');
const big = page.locator('.dial-n');
assert.equal(await big.innerText(), '13.5');
await button('Heavier').click();
assert.equal(await big.innerText(), '16');
await pause(600); // Let the dial settle, as it can be caught mid-spring.
const d = await page.locator('.dial').boundingBox();
const [cx, cy, r] = [d.x + d.width / 2, d.y + d.height / 2, d.width * 0.4];
const at = (deg) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
await page.mouse.move(...at(0));
await page.mouse.down();
for (let a = 0; a <= 50; a += 5) await page.mouse.move(...at(a));
await shot('05-dial-turning');
await page.mouse.up();
assert.equal(await big.innerText(), '11.5', 'two settings lighter after turning 50 degrees');
for (let i = 0; i < 20; i++) await button('Heavier').click();
assert.equal(await big.innerText(), '24');
for (let i = 0; i < 20; i++) await button('Lighter').click();
assert.equal(await big.innerText(), '2.5');
for (let i = 0; i < 9; i++) await button('Heavier').click();
assert.equal(await big.innerText(), '13.5');

// How to. Nothing from YouTube until asked.
await button('How to').click();
await pause(600);
await shot('06-how-to');
assert.equal(youtube.length, 0, 'nothing loads from YouTube before Show video');
await page.getByRole('button', { name: 'Close', exact: true }).click();
await pause(600);

// One tap logs a set. Then undo, the keyboard, correcting, and reopening.
await button('Finish set 1').click();
await has('Sit and rest');
await pause(500);
await shot('07-rest');
await button('Undo set').click();
await has('Finish set 1');
await button('One rep more').click();
await button('Finish set 1').click();
await has('Set 1: 9');
await button("I'm ready").click();
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Shift+ArrowUp');
assert.equal(await big.innerText(), '16');
await page.keyboard.press('Shift+ArrowDown');
await button('Correct set 1').click();
await button('One rep fewer').click();
await button('Save set 1').click();
await has('Set 1: 8');
await page.locator('body').click({ position: { x: 5, y: 400 } });
await page.keyboard.press('Enter');
await has('Set 2: 8');
const before = await page.locator('.time').innerText();
await page.reload();
await has('Sit and rest');
await has('Set 2: 8');
console.log('rest before and after reopening:', before, await page.locator('.time').innerText());
await button('+15 s').click();
await button("I'm ready").click();
await button('Finish set 3').click();
await has('One-arm row');
await has('Get ready: One dumbbell at 9.5 kg. Bench flat.');
await pause(600);
await shot('08-next-exercise');

// Reorder and skip.
await button('Exercises in this workout').click();
await button('Move Seated curl up').click();
await button('Skip Ab roller').click();
await pause(500);
await shot('09-list');
await button('Bring back').click();
await page.getByRole('button', { name: 'Close', exact: true }).click();
await pause(500);

// Everything else.
for (let i = 0; i < 14; i++) {
  if (await button("I'm ready").count()) await button("I'm ready").click();
  if (i === 3) { await pause(500); await shot('10-bodyweight'); }
  await button(/^Finish set/).click();
}
await has("That's every set");
await setPain('pain-after', 5);
await shot('11-pain-after');
await button('Finish workout').click();
await pause(2200);
await shot('12-finish');
await has('XP for finishing Workout A');
await has('Session finished');
await button('Done').click();
await has('Workout B');
await has('Done for today');
await pause(700);
await shot('13-today-after');

// Reopening keeps it all, and starting again asks first.
await page.reload();
await has('Workout B');
await setPain('pain-before', 1);
await has('Good to go with the full workout.'); // Sore after the last one, but only today's score counts.
await button('Start workout').click();
await has('Train again today?');
await button('Start anyway').click();
await button("I'm warm, start set 1").click();
await button('Finish set 1').click();

// Stop for pain.
await button('Sharp pain').click();
await pause(500);
await shot('14-sharp-pain');
await button('End workout now').click();
await has('Workout A');

await page.goto(`${url}#/settings`);
await pause(300);
await shot('15-settings');

assert.deepEqual(problems, [], 'no errors in the console');
await browser.close();
console.log('All steps passed');
