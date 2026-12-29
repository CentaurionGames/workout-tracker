import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';
import rules from '../firestore.rules?raw';

let env: RulesTestEnvironment;
beforeAll(async () => {
  if (!rules.includes("'OWNER_UID'")) throw new Error('The placeholder is missing from firestore.rules');
  env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules: rules.replace('OWNER_UID', 'owner') } });
  await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/owner/sets/a'), { reps: 8 }));
});
afterAll(() => env.cleanup());

const PATHS = ['users/owner/settings/main', 'users/owner/sessions/s', 'users/owner/sets/a', 'users/owner/adjustments/x', 'users/owner/pushups/p', 'users/owner/boxing/b'];

describe('security rules', () => {
  it('let the owner read, write and delete', async () => {
    const db = env.authenticatedContext('owner').firestore();
    for (const path of PATHS) {
      await assertSucceeds(setDoc(doc(db, path), { a: 1 }));
      await assertSucceeds(getDoc(doc(db, path)));
    }
    await assertSucceeds(getDocs(collection(db, 'users/owner/sets')));
    await assertSucceeds(deleteDoc(doc(db, 'users/owner/sessions/s')));
  });
  it.each([['another user', 'stranger'], ['someone signed out', null]])('keep %s out', async (_, uid) => {
    const db = (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
    for (const path of PATHS) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(setDoc(doc(db, path), { a: 1 }));
      await assertFails(deleteDoc(doc(db, path)));
    }
    await assertFails(getDocs(collection(db, 'users/owner/sets')));
  });
  it('give another user no space of their own, and nobody anything elsewhere', async () => {
    await assertFails(setDoc(doc(env.authenticatedContext('stranger').firestore(), 'users/stranger/sets/a'), { a: 1 }));
    await assertFails(setDoc(doc(env.authenticatedContext('owner').firestore(), 'other/a'), { a: 1 }));
  });
});
