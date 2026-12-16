// Two devices and a real Firebase emulator. Needs the emulators, and a build made with
// VITE_FIREBASE_EMULATOR=yes:  node e2e/sync.mjs http://localhost:4173/workout-tracker/ [folder for screenshots]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const [url, shots] = process.argv.slice(2);
const PROJECT = 'demo-workouts';
const person = (name) => ({ email: `${name}@example.com`, password: `made-up-${Math.random().toString(36).slice(2)}` });
const signUp = async (who) => {
  const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...who, returnSecureToken: true }),
  });
  return (await r.json()).localId;
};
const [owner, stranger] = [person('owner'), person('stranger')];
const uid = await signUp(owner);
await signUp(stranger);
const rules = readFileSync('firestore.rules', 'utf8').replace('OWNER_UID', uid);
const put = await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}:securityRules`, {
  method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rules: { files: [{ content: rules }] } }),
});
assert.ok(put.ok, await put.text());
const count = async (name) => {
  const r = await fetch(`http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}/${name}?pageSize=300`, { headers: { authorization: 'Bearer owner' } });
  return ((await r.json()).documents ?? []).length;
};

const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];
async function device(userAgent, width) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, ...(userAgent ? { userAgent } : {}) });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on('pageerror', (e) => problems.push(String(e)));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const has = (t) => page.getByText(t).first().waitFor();
  const open = (path) => page.evaluate((p) => { location.hash = `/${p}`; }, path);
  const shot = async (name) => { await page.waitForTimeout(600); if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); };
  const signIn = async (who) => {
    await open('settings/sync');
    await page.getByLabel('Email').fill(who.email);
    await page.getByLabel('Password').fill(who.password);
    await button('Sign in').click();
  };
  const startWorkout = async () => {
    await open('');
    const box = await page.locator('#pain-before').boundingBox();
    await page.mouse.click(box.x + 22, box.y + 22);
    await button('Start workout').click();
    await button("I'm warm, start set 1").click();
  };
  await page.goto(url);
  await has('Workout A');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  return { context, page, button, has, open, shot, signIn, startWorkout };
}
const finishSet = async (d) => {
  const ready = d.page.getByRole('button', { name: "I'm ready" });
  await d.page.waitForTimeout(700);
  if (await ready.isVisible()) await ready.click();
  await d.page.getByRole('button', { name: /^Finish set/ }).click();
};
const until = async (what, test) => {
  for (let i = 0; i < 60; i++) { if (await test()) return; await new Promise((r) => setTimeout(r, 250)); }
  assert.fail(`Timed out waiting for ${what}`);
};

const phone = await device('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile/15E148 Safari/604.1', 390);

// Nothing goes to Firebase until signing in.
await phone.open('settings/sync');
await phone.shot('40-signed-out');
await phone.signIn({ ...owner, password: 'wrong-one' });
await phone.has("That email and password don't match.");

// Log before signing in, then upload it.
await phone.startWorkout();
await finishSet(phone);
await phone.page.waitForTimeout(500);
await phone.signIn(owner);
await phone.has("Add this device's workouts to your account?");
await phone.shot('41-upload');
await phone.button('Upload 1 session').click();
await phone.page.getByText('Synced', { exact: true }).waitFor();
await phone.shot('42-synced');
assert.equal(await count('sessions'), 1);
assert.equal(await count('sets'), 1);

// The Mac has nothing on it, so it just catches up, and sees the workout under way.
const mac = await device(undefined, 390);
await mac.signIn(owner);
await mac.page.getByText('Synced', { exact: true }).waitFor();
await mac.open('');
await mac.has('Workout under way on your iPhone');
await mac.has('1 of 15 sets logged.');
await mac.shot('43-elsewhere');

// Offline on the phone: log, force close, reopen, reconnect.
await phone.context.setOffline(true);
await phone.open('workout');
await finishSet(phone);
await phone.page.waitForTimeout(800);
await phone.open('settings/sync');
await phone.has(/Saved on this device\. \d change/);
await phone.shot('44-offline');
await phone.page.close();
phone.page = await phone.context.newPage();
await phone.page.goto(url);
await phone.page.getByText('2 of 15 sets logged.').waitFor();
assert.equal(await count('sets'), 1);
await phone.context.setOffline(false);
await until('the offline set to arrive', async () => (await count('sets')) === 2);
await mac.has('2 of 15 sets logged.');
await phone.page.getByText('Synced', { exact: true }).waitFor();

// Opened offline with nothing to send, then reconnected.
await phone.context.setOffline(true);
await phone.page.reload();
await phone.page.getByText('2 of 15 sets logged.').waitFor();
await phone.page.waitForTimeout(12_000); // Firebase gives up waiting after 10 seconds.
await phone.context.setOffline(false);
await phone.page.getByText('Synced', { exact: true }).waitFor();

// Move the workout to the Mac. The phone lets go of it.
await phone.page.evaluate(() => { location.hash = '/workout'; });
await mac.button('Continue here').click();
await phone.page.getByText(/Workout under way on your/).waitFor();
await finishSet(mac);
await until('the third set', async () => (await count('sets')) === 3);
await phone.page.getByText('3 of 15 sets logged.').waitFor();

// Signing out keeps the workouts here. Signing in again picks up without asking.
await mac.open('settings/sync');
await mac.page.getByText('Synced', { exact: true }).waitFor();
await mac.button('Sign out').click();
await mac.page.getByLabel('Password').waitFor();
await mac.open('');
await mac.has('3 of 15 sets logged.');
await mac.signIn(owner);
await mac.page.getByText('Synced', { exact: true }).waitFor();

// Another login gets nothing.
const other = await device(undefined, 390);
await other.signIn(stranger);
await other.has("Firebase won't let this login in");
await other.shot('45-stranger');
await other.open('');
assert.equal(await other.page.getByText('sets logged').count(), 0);

assert.deepEqual(problems, []);
console.log('All sync steps passed');
await browser.close();
