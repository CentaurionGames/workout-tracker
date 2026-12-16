# Setup guide

The app works without any of the Firebase steps. They add syncing between your devices.
Button names were checked against Firebase's own guides in December 2026. If one has moved, look for the closest match.

**Never share or save in this project:** your password, or a "service account" key. The app needs neither.

## 1. Create the Firebase project (free, no card)

1. Go to <https://console.firebase.google.com> and sign in with a Google account.
2. Choose to create a project and give it any name, such as `workouts`.
3. Gemini and Google Analytics are optional. Leave both off.
4. Click **Create project** and wait for the project's overview page.

Stay on the free **Spark** plan. If a page asks you to upgrade or add a card, go back: nothing here needs it.

## 2. Get the app's settings

1. On the overview page, click the **Web** icon, `</>`. If you don't see it, click **Add app** first.
2. Type a nickname, such as `workouts`. Leave Firebase Hosting unticked if it is offered. Click **Register app**.
3. Firebase shows some code containing `const firebaseConfig = { ... }`. Copy the part from `{` to `}`.
4. Paste it into `src/config/firebase.ts`, in the line that starts `const LIVE`.
   Replace only the **last** `null`, just before the semicolon. Leave the first one, and keep the semicolon.

To find it again: **Project settings** (the gear), then the **Your apps** card, then **Config**.

These settings are safe to publish. They say which project to talk to. The rules in step 5 are what keep your data private.
GitHub may still email you about a "Google API key". Firebase's guide says these keys are fine in public code.

## 3. Create your login

1. In the left menu, open **Security**, then **Authentication**. Click **Get started** if you see it.
2. Open the **Sign-in method** tab, choose **Email/password**, switch on the first option only, and click **Save**.
3. Open the **Users** tab and click **Add user**. Type your email and a new, strong password that you use nowhere else. Save it in your password manager.
4. Your login now appears in the list. Copy its **User UID**, a long mix of letters and numbers. You need it in step 5.
5. Open the **Settings** tab, then **User actions**. If there is an option that lets people create accounts, switch it off and save. If there isn't, carry on: the rules already keep everyone else out.

## 4. Create the database

1. In the left menu, open **Databases & Storage**, then **Firestore**. Click **Create database**.
2. If asked for an edition, choose **Standard**. If asked for a database ID, leave it as `(default)`.
3. Choose a location near you. It can't be changed later.
4. Choose **Production mode**, then click **Create**.

## 5. Lock it to you

1. Still in **Firestore**, open the **Rules** tab.
2. Delete everything there and paste in all of [`firestore.rules`](firestore.rules).
3. Replace `OWNER_UID` with your User UID from step 3. Keep the quote marks around it.
4. Click **Publish**.

## 6. Turn on sync

1. Publish the app with the settings from step 2. This happens on GitHub, not in Firebase: push the change to the `main` branch and it is live a few minutes later. If Claude is helping you, just ask it to publish.
2. Open the app while online, and tap **Update now** when it offers.
3. On the device that has your workouts, go to **Settings**, then **Sync**, and sign in. Tap **Upload** when it asks.
4. Wait for **Synced**, then sign in on your other devices.

If it says Firebase won't let this login in, check step 5: the UID must match exactly, and the rules must be published.

## Install the app

- **iPhone:** open the link in Safari, tap **Share**, then **Add to Home Screen**. Always log from that icon. Open it once while online.
- **Mac:** in Safari, choose **File**, then **Add to Dock** (macOS Sonoma or later). In Chrome, use the install icon in the address bar.
- **Windows:** in Edge or Chrome, use the install icon in the address bar.

Sign in separately on each one, as an installed app doesn't share its data with the browser.

## Update the app

When a new version is ready, the app shows **Update available**. It never updates in the middle of a workout.

## Publish your own copy on GitHub Pages

1. Put the project in a GitHub repository named `workout-tracker`. For another name, change `base` in `vite.config.ts` to match.
2. In the repository, open **Settings**, then **Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main`. The **Actions** tab shows the progress, and the address of the app at the end.

## If something goes wrong

- **Signed out, offline, or not syncing:** keep logging. Everything is saved on the device first and sent later.
- **Forgotten password:** type your email under **Settings**, **Sync**, then tap **Forgot password**.
- **Free limits:** 50,000 reads and 20,000 writes a day. The app only fetches what changed, and a workout uses about a hundred.
