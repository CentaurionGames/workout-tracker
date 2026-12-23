import { describe, expect, it } from 'vitest';
import { isLateNight, localDate } from '../src/logic/dates';

describe('the day a workout counts for', () => {
  it.each([
    ['late on Wednesday', new Date(2026, 11, 23, 23, 59), '2026-12-23'],
    ['half past midnight', new Date(2026, 11, 24, 0, 30), '2026-12-23'],
    ['1 am on Thursday', new Date(2026, 11, 24, 1, 0), '2026-12-23'],
    ['just before 4 am', new Date(2026, 11, 24, 3, 59, 59), '2026-12-23'],
    ['4 am', new Date(2026, 11, 24, 4, 0), '2026-12-24'],
    ['an early start', new Date(2026, 11, 24, 5, 30), '2026-12-24'],
    ['the first of a month', new Date(2028, 2, 1, 1, 0), '2028-02-29'],
    ['New Year', new Date(2027, 0, 1, 0, 30), '2026-12-31'],
  ])('%s', (_, now, date) => expect(localDate(now)).toBe(date));
  it('says when it is still the day before', () => {
    expect(isLateNight(new Date(2026, 11, 24, 1, 0))).toBe(true);
    expect(isLateNight(new Date(2026, 11, 24, 4, 0))).toBe(false);
  });
});
