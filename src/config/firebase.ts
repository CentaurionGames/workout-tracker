import type { FirebaseOptions } from 'firebase/app';

/**
 * The settings Firebase shows for the web app. See SETUP.md, step 2. They only say which project
 * to talk to and are not a secret. firestore.rules is what keeps the data private.
 * While this is null the app saves on the device only.
 */
const LIVE: FirebaseOptions | null = null;

/** Used by the automated tests, which run against a made-up project on the test machine. */
export const USE_EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === 'yes';

export const FIREBASE: FirebaseOptions | null = USE_EMULATOR ? { apiKey: 'demo', projectId: 'demo-workouts' } : LIVE;
