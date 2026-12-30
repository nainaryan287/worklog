export type Session = { id: string; subject_id: string | null; topic: string; title: string; notes: string; tags: string[]
  started_at: string; ended_at: string | null; paused_at: string | null; paused_seconds: number }
export type Days = Record<string, number>
export function focused(s: Session, now = Date.now()) {
  const end = s.ended_at ? Date.parse(s.ended_at) : s.paused_at ? Date.parse(s.paused_at) : now
  return Math.max(0, (end - Date.parse(s.started_at)) / 1000 - s.paused_seconds)
}
export const dayKey = (t: number, tz: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t)
export const addDays = (k: string, n: number) => new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10)
/** Focused seconds per day. Sessions crossing midnight are split in proportion to elapsed time. */
export function byDay(list: Session[], tz: string): Days {
  const out: Days = {}
  for (const s of list) {
    if (!s.ended_at) continue
    const a = Date.parse(s.started_at), b = Date.parse(s.ended_at), f = focused(s)
    for (let t = a; t < b; ) {
      const next = Math.min(b, (Math.floor(t / 9e5) + 1) * 9e5), k = dayKey(t, tz)
      out[k] = (out[k] ?? 0) + f * (next - t) / (b - a)
      t = next
    }
  }
  return out
}
export function range(days: Days, from: string, to: string) {
  const out: { day: string; secs: number }[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push({ day: d, secs: days[d] ?? 0 })
  return out
}
export const total = (r: { secs: number }[]) => r.reduce((a, x) => a + x.secs, 0)
export const pctChange = (now: number, before: number) => before === 0 ? null : (now - before) / before * 100
export function streaks(days: Days, threshold: number, today: string) {
  const ok = Object.keys(days).filter(d => days[d] >= threshold && d <= today).sort()
  let longest = 0, run = 0, prev = ''
  for (const d of ok) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; longest = Math.max(longest, run); prev = d }
  return { longest, current: prev === today || prev === addDays(today, -1) ? run : 0 }
}
export const hm = (s: number) => { const m = Math.round(s / 60); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m` }
