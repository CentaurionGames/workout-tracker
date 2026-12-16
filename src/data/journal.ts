import type { Change } from './storage';

/**
 * A safety copy of changes that storage has not confirmed. The main database takes a few
 * milliseconds to save, and closing the app in that moment would lose the set. This is
 * written straight away, and anything left in it is saved the next time the app opens.
 */
export interface Journal {
  read(): Change[];
  write(changes: readonly Change[]): void;
}

const KEY = 'workout-tracker:unconfirmed';

export const browserJournal: Journal = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Change[];
    } catch {
      return [];
    }
  },
  write(changes) {
    try {
      if (changes.length) localStorage.setItem(KEY, JSON.stringify(changes));
      else localStorage.removeItem(KEY);
    } catch {
      // Full or blocked. The main database is still being written to, so only make sure
      // that an older copy is not left behind.
      try { localStorage.removeItem(KEY); } catch { /* Nothing more to do. */ }
    }
  },
};
