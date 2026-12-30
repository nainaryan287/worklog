import { expect, test } from 'vitest'
import { byDay, focused, pctChange, streaks, range, total, type Session } from './analytics'
const s = (a: string, b: string, p = 0) => ({ started_at: a, ended_at: b, paused_at: null, paused_seconds: p }) as Session
test('duration excludes breaks', () => expect(focused(s('2026-01-01T10:00Z', '2026-01-01T11:00Z', 600))).toBe(3000))
test('midnight split in local timezone', () => expect(byDay([s('2026-01-01T18:00Z', '2026-01-01T19:00Z')], 'Asia/Kolkata'))
  .toEqual({ '2026-01-01': 1800, '2026-01-02': 1800 }))
test('zero baseline', () => { expect(pctChange(5, 0)).toBeNull(); expect(pctChange(15, 10)).toBe(50) })
test('streaks', () => expect(streaks({ '2026-01-01': 60, '2026-01-02': 60, '2026-01-04': 60 }, 60, '2026-01-05'))
  .toEqual({ longest: 2, current: 1 }))
test('range across months', () => expect(total(range({ '2026-01-31': 1, '2026-02-01': 2 }, '2026-01-31', '2026-02-01'))).toBe(3))
