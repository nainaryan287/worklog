import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session as Auth } from '@supabase/supabase-js'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from './lib/supabase'
import { addDays, byDay, dayKey, focused, hm, pctChange, range, streaks, total, type Session } from './lib/analytics'
import './style.css'

type Subject = { id: string; name: string }
type Prefs = { daily_goal_min: number; streak_min: number; timezone: string }
const fields = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string> }
type Run = (q: PromiseLike<{ error: { message: string } | null }>) => Promise<boolean>

function Login({ recovery, done }: { recovery: boolean; done: () => void }) {
  const [msg, setMsg] = useState(''), [mode, setMode] = useState<'in' | 'up' | 'reset'>('in'), [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    const { email, password } = fields(e); setBusy(true)
    const redirect = location.origin
    const { error } = recovery ? await supabase.auth.updateUser({ password })
      : mode === 'in' ? await supabase.auth.signInWithPassword({ email, password })
      : mode === 'up' ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
      : await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect })
    setBusy(false)
    setMsg(error ? error.message : mode === 'in' ? '' : 'Check your email to continue.')
    if (recovery && !error) done()
  }
  const label = recovery ? 'Set new password' : { in: 'Sign in', up: 'Create account', reset: 'Send reset link' }[mode]
  return <form onSubmit={submit} className="mx-auto mt-24 flex max-w-xs flex-col gap-3 p-4">
    <h1 className="text-xl font-semibold">Worklog</h1>
    {!recovery && <input name="email" type="email" placeholder="Email" required />}
    {(recovery || mode !== 'reset') && <input name="password" type="password" placeholder="Password" minLength={8} required />}
    <button className="go" disabled={busy}>{label}</button>
    <p role="status">{msg}</p>
    {!recovery && (['in', 'up', 'reset'] as const).filter(m => m !== mode).map(m =>
      <button type="button" key={m} onClick={() => { setMode(m); setMsg('') }}>{{ in: 'Sign in', up: 'Create account', reset: 'Forgot password' }[m]}</button>)}
  </form>
}

function Timer({ active, subjects, run }: { active?: Session; subjects: Subject[]; run: Run }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  if (!active) return <form className="row" onSubmit={e => { const f = fields(e)
      run(supabase.from('sessions').insert({ subject_id: f.subject || null, topic: f.topic, title: f.title })) }}>
    <SubjectSelect subjects={subjects} /><input name="topic" placeholder="Topic" /><input name="title" placeholder="Session title" />
    <button className="go">Start session</button></form>
  const secs = Math.floor(focused(active, now)), paused = active.paused_at
  const extra = () => paused ? Math.floor((Date.now() - Date.parse(paused)) / 1000) : 0
  // The state filter rejects a change if another device already paused or resumed.
  const change = (v: object) => { const q = supabase.from('sessions').update(v).eq('id', active.id).is('ended_at', null)
    run((paused ? q.eq('paused_at', paused) : q.is('paused_at', null)).select().single()) }
  return <section>
    <p className="muted">{paused ? 'Paused' : 'Studying'}: {subjects.find(s => s.id === active.subject_id)?.name ?? 'No subject'} {active.topic && `/ ${active.topic}`}</p>
    <p className="my-4 text-5xl tabular-nums">{[secs / 3600, secs / 60 % 60, secs % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':')}</p>
    <form className="row" onSubmit={e => { const f = fields(e)
      change({ ended_at: paused ?? new Date().toISOString(), paused_at: null, notes: f.notes, tags: f.tags.split(',').map(t => t.trim()).filter(Boolean) }) }}>
      <button type="button" onClick={() => change(paused ? { paused_at: null, paused_seconds: active.paused_seconds + extra() } : { paused_at: new Date().toISOString() })}>{paused ? 'Resume' : 'Pause'}</button>
      <input name="notes" placeholder="Notes" /><input name="tags" placeholder="Tags, comma separated" />
      <button className="go">End and save</button>
      <button type="button" onClick={() => confirm('Discard this session?') && run(supabase.from('sessions').delete().eq('id', active.id))}>Discard</button>
    </form></section>
}
const SubjectSelect = ({ subjects, value }: { subjects: Subject[]; value?: string | null }) =>
  <select name="subject" defaultValue={value ?? ''} aria-label="Subject"><option value="">No subject</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>

const local = (iso?: string | null) => iso ? new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''
function History({ list, subjects, tz, run }: { list: Session[]; subjects: Subject[]; tz: string; run: Run }) {
  const [q, setQ] = useState(''), [page, setPage] = useState(0), [edit, setEdit] = useState<Session | 'new'>()
  const name = (id: string | null) => subjects.find(s => s.id === id)?.name ?? 'No subject'
  const rows = list.filter(s => s.ended_at && `${name(s.subject_id)} ${s.topic} ${s.title} ${s.tags.join(' ')} ${dayKey(Date.parse(s.started_at), tz)}`.toLowerCase().includes(q.toLowerCase()))
  const old = edit === 'new' ? undefined : edit
  async function save(e: FormEvent<HTMLFormElement>) {
    const f = fields(e)
    // Keep exact stored times unless the person changed them.
    const time = (v: string, was?: string | null) => was && v === local(was) ? was : new Date(v).toISOString()
    const row = { subject_id: f.subject || null, topic: f.topic, title: f.title, started_at: time(f.start, old?.started_at), ended_at: time(f.end, old?.ended_at), paused_seconds: old && Number(f.break) === Math.round(old.paused_seconds / 60) ? old.paused_seconds : Number(f.break) * 60 }
    if (Date.parse(row.ended_at) > Date.now() || (Date.parse(row.ended_at) - Date.parse(row.started_at)) / 1000 <= row.paused_seconds) return alert('End must be in the past and focused time must be above zero.')
    if (await run(old ? supabase.from('sessions').update(row).eq('id', old.id) : supabase.from('sessions').insert(row))) setEdit(undefined)
  }
  function csv() {
    const cell = (v: string) => `"${v.replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`
    const text = [['start', 'end', 'focused_seconds', 'subject', 'topic', 'title', 'tags', 'notes'], ...rows.map(s => [s.started_at, s.ended_at!, String(Math.round(focused(s))), name(s.subject_id), s.topic, s.title, s.tags.join(';'), s.notes])].map(r => r.map(cell).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'worklog.csv'; a.click()
  }
  return <>
    <div className="row"><input placeholder="Search history" value={q} onChange={e => { setQ(e.target.value); setPage(0) }} /><button onClick={() => setEdit('new')}>Add past session</button><button onClick={csv}>Export CSV</button></div>
    {edit && <form key={old?.id ?? 'new'} className="row mt-3" onSubmit={save}>
      <SubjectSelect subjects={subjects} value={old?.subject_id} /><input name="topic" placeholder="Topic" defaultValue={old?.topic} /><input name="title" placeholder="Title" defaultValue={old?.title} />
      <label>Start <input name="start" type="datetime-local" required defaultValue={local(old?.started_at)} /></label><label>End <input name="end" type="datetime-local" required defaultValue={local(old?.ended_at)} /></label>
      <label>Break minutes <input name="break" type="number" min="0" defaultValue={Math.round((old?.paused_seconds ?? 0) / 60)} /></label>
      <button className="go">Save session</button><button type="button" onClick={() => setEdit(undefined)}>Close</button></form>}
    {!rows.length && <p className="muted mt-6">No sessions found. Start the timer or add a past session.</p>}
    {rows.slice(page * 25, page * 25 + 25).map(s => <div className="line" key={s.id}>
      <div className="min-w-0 break-words"><b>{name(s.subject_id)}</b> {s.topic} {s.title}<div className="muted">{new Date(s.started_at).toLocaleString(undefined, { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' })} {s.tags.map(t => `#${t}`).join(' ')}</div></div>
      <div className="row"><span>{hm(focused(s))}</span><button onClick={() => setEdit(s)}>Edit</button><button onClick={() => confirm('Delete this session?') && run(supabase.from('sessions').delete().eq('id', s.id))}>Delete</button></div></div>)}
    <div className="row mt-3"><button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button><button disabled={(page + 1) * 25 >= rows.length} onClick={() => setPage(page + 1)}>Next</button></div>
  </>
}

function Dashboard({ list, subjects, prefs }: { list: Session[]; subjects: Subject[]; prefs: Prefs }) {
  const today = dayKey(Date.now(), prefs.timezone)
  const [from, setFrom] = useState(addDays(today, -6)), [to, setTo] = useState(today)
  const days = byDay(list, prefs.timezone), first = Object.keys(days).sort()[0] ?? today
  const valid = from && to && from <= to
  const cur = valid ? range(days, from, to) : [], n = cur.length
  const prev = valid ? total(range(days, addDays(from, -n), addDays(from, -1))) : 0
  const sum = total(cur), diff = sum - prev, pct = pctChange(sum, prev), st = streaks(days, prefs.streak_min * 60, today)
  const preset = (a: string) => { setFrom(a); setTo(today) }
  const perSubject = [...subjects, { id: '', name: 'No subject' }].map(s => ({ name: s.name, secs: total(range(list.reduce((m, x) => { if ((x.subject_id ?? '') === s.id) m.push(x); return m }, [] as Session[]).length ? byDay(list.filter(x => (x.subject_id ?? '') === s.id), prefs.timezone) : {}, from, to)) })).filter(s => valid && s.secs > 0).sort((a, b) => b.secs - a.secs)
  const stats = [['Today', hm(days[today] ?? 0)], ['Selected range', hm(sum)], ['Daily average', hm(n ? sum / n : 0)], ['Days studied', `${cur.filter(d => d.secs > 0).length} of ${n}`],
    ['Current streak', `${st.current} days`], ['Longest streak', `${st.longest} days`], ['Today’s goal', `${Math.round((days[today] ?? 0) / (prefs.daily_goal_min * 60) * 100)}%`], ['All time', hm(Object.values(days).reduce((a, b) => a + b, 0))]]
  return <>
    <div className="row mb-4">
      <button onClick={() => preset(today)}>Today</button>{[7, 30, 90].map(d => <button key={d} onClick={() => preset(addDays(today, 1 - d))}>{d} days</button>)}<button onClick={() => preset(first)}>All</button>
      <input aria-label="From" type="date" value={from} onChange={e => setFrom(e.target.value)} /><input aria-label="To" type="date" value={to} onChange={e => setTo(e.target.value)} /></div>
    <div className="stats">{stats.map(([k, v]) => <div key={k}><span className="muted">{k}</span><b>{v}</b></div>)}</div>
    <p className="mt-3">{diff >= 0 ? '▲' : '▼'} {hm(Math.abs(diff))} {pct === null ? '(no study in the previous period, so no percentage)' : `(${pct.toFixed(1)}%)`} compared with the previous {n} days. This measures study time, not learning outcomes.</p>
    <h2>Daily focused minutes</h2>
    {sum ? <ResponsiveContainer width="100%" height={260}><BarChart data={cur.map(d => ({ day: d.day, minutes: Math.round(d.secs / 60) }))}>
      <CartesianGrid stroke="#272C2D" vertical={false} /><XAxis dataKey="day" stroke="#92999B" minTickGap={24} /><YAxis stroke="#92999B" width={40} />
      <Tooltip cursor={{ fill: '#171A1B' }} contentStyle={{ background: '#171A1B', border: '1px solid #272C2D' }} /><Bar dataKey="minutes" fill="#3ECF8E" isAnimationActive={false} /></BarChart></ResponsiveContainer>
      : <p className="muted">No study recorded in this range.</p>}
    <h2>Time by subject</h2>
    {perSubject.map(s => <div key={s.name} className="mb-2"><div className="flex justify-between gap-3"><span>{s.name}</span><span>{hm(s.secs)}</span></div><div className="h-1.5 bg-[#3ECF8E]" style={{ width: `${s.secs / sum * 100}%` }} /></div>)}
  </>
}

function Settings({ prefs, subjects, run }: { prefs: Prefs; subjects: Subject[]; run: Run }) {
  return <>
    <form className="row" key={JSON.stringify(prefs)} onSubmit={e => { const f = fields(e)
      try { dayKey(0, f.timezone) } catch { return alert('Unknown timezone. Use a name like Asia/Kolkata.') }
      run(supabase.from('preferences').upsert({ daily_goal_min: +f.goal, streak_min: +f.streak, timezone: f.timezone })) }}>
      <label>Daily goal (minutes) <input name="goal" type="number" min="1" max="1440" defaultValue={prefs.daily_goal_min} /></label>
      <label>Streak minimum (minutes) <input name="streak" type="number" min="1" max="1440" defaultValue={prefs.streak_min} /></label>
      <label>Timezone <input name="timezone" defaultValue={prefs.timezone} /></label><button className="go">Save settings</button></form>
    <h2>Subjects</h2>
    <form className="row" onSubmit={async e => { const el = e.currentTarget, f = fields(e); if (await run(supabase.from('subjects').insert({ name: f.name.trim() }))) el.reset() }}><input name="name" placeholder="Subject name" required maxLength={60} /><button>Add subject</button></form>
    {subjects.map(s => <div className="line" key={s.id}><span>{s.name}</span><div className="row">
      <button onClick={() => { const name = prompt('New name', s.name)?.trim(); if (name) run(supabase.from('subjects').update({ name }).eq('id', s.id)) }}>Rename</button>
      <button onClick={() => confirm('Delete subject? Its sessions are kept without a subject.') && run(supabase.from('subjects').delete().eq('id', s.id))}>Delete</button></div></div>)}
    <h2>Account</h2><button onClick={() => supabase.auth.signOut()}>Sign out</button>
  </>
}

const pages = ['Dashboard', 'Study timer', 'History', 'Settings'] as const
function Workspace() {
  const [page, setPage] = useState<typeof pages[number]>('Dashboard'), [error, setError] = useState('')
  const [data, setData] = useState<{ sessions: Session[]; subjects: Subject[]; prefs: Prefs }>()
  const load = useCallback(async () => {
    const sessions: Session[] = []
    for (let i = 0; ; i += 1000) {
      const r = await supabase.from('sessions').select('*').order('started_at', { ascending: false }).order('id').range(i, i + 999)
      if (r.error) return setError(r.error.message)
      sessions.push(...r.data); if (r.data.length < 1000) break
    }
    const [s, p] = await Promise.all([supabase.from('subjects').select('*').order('name'), supabase.from('preferences').select('*').maybeSingle()])
    if (s.error || p.error) return setError((s.error ?? p.error)!.message)
    setData({ sessions, subjects: s.data, prefs: p.data ?? { daily_goal_min: 120, streak_min: 15, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } })
  }, [])
  useEffect(() => { load(); const f = () => { load() }; addEventListener('focus', f); addEventListener('online', f); return () => { removeEventListener('focus', f); removeEventListener('online', f) } }, [load])
  const run: Run = async q => { const { error } = await q; setError(error ? `Not saved: ${error.message}. Check your connection and try again.` : ''); await load(); return !error }
  return <div className="shell">
    <nav>{pages.map(p => <button key={p} aria-current={p === page || undefined} onClick={() => setPage(p)}>{p}</button>)}</nav>
    <main><h1 className="mb-5 text-lg font-semibold">{page}</h1>
      {error && <p role="alert" className="mb-4 text-red-400">{error} <button onClick={() => { setError(''); load() }}>Retry</button></p>}
      {!data ? !error && <p className="muted">Loading your sessions…</p>
        : page === 'Dashboard' ? <Dashboard list={data.sessions} subjects={data.subjects} prefs={data.prefs} />
        : page === 'Study timer' ? <Timer active={data.sessions.find(s => !s.ended_at)} subjects={data.subjects} run={run} />
        : page === 'History' ? <History list={data.sessions} subjects={data.subjects} tz={data.prefs.timezone} run={run} />
        : <Settings prefs={data.prefs} subjects={data.subjects} run={run} />}
    </main></div>
}

function App() {
  const [auth, setAuth] = useState<Auth | null>(), [recovery, setRecovery] = useState(false)
  useEffect(() => { const { data } = supabase.auth.onAuthStateChange((e, s) => { setAuth(s); if (e === 'PASSWORD_RECOVERY') setRecovery(true) }); return () => data.subscription.unsubscribe() }, [])
  if (auth === undefined) return <p className="p-6">Loading…</p>
  return !auth || recovery ? <Login recovery={recovery} done={() => setRecovery(false)} /> : <Workspace key={auth.user.id} />
}
createRoot(document.getElementById('root')!).render(<App />)
