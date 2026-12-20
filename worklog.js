// Supabase connection. The publishable key is designed to be public; Row Level Security protects each user's data.
const C = { SUPABASE_URL: 'https://jhyvnelznwrdgpunxvlc.supabase.co', SUPABASE_KEY: 'sb_publishable_rJSBl7V6IH-OKlY2dB_8IQ_jjnA-r-f' }, $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PAL = ['#10A77A', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6', '#EC4899', '#64748B'];
const DEF = { daily_goal_minutes: 360, weekly_goal_minutes: 2520, monthly_goal_minutes: 10800, streak_threshold_minutes: 120, heatmap_thresholds: [0, 120, 240, 360, 480] };
let sb, user = null, recovery = false, authMode = 'in', busy = false, S = { subjects: [], sessions: [], settings: {}, tab: 'dash', loaded: false };

// ---- dates & time (all dates are plain YYYY-MM-DD in the browser's local timezone; weeks start Monday) ----
const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date()), fmt = m => `${Math.floor(m / 60)}h ${Math.round(m % 60)}m`;
const mondayOf = s => addDays(s, -((new Date(s + 'T00:00').getDay() + 6) % 7));
const tm = t => { const [h, m] = t.split(':'); return +h * 60 + +m; };
const cfg = () => ({ ...DEF, ...S.settings });
const toast = (m, err) => { const t = $('#toast'); t.textContent = m; t.className = err ? 'err show' : 'show'; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3500); };

// ---- calculation core: overlapping timed sessions are merged per day, duration-only sessions add in full ----
function byDay(list) {
  const days = new Map();
  for (const s of list) { const d = days.get(s.session_date) || { iv: [], flat: 0 };
    if (s.start_time && s.end_time) d.iv.push([tm(s.start_time), tm(s.end_time)]); else d.flat += s.duration_minutes; days.set(s.session_date, d); }
  const out = new Map();
  for (const [date, { iv, flat }] of days) { iv.sort((a, b) => a[0] - b[0]); let tot = flat, cs = -1, ce = -1;
    for (const [s, e] of iv) { if (ce < 0 || s > ce) { if (ce >= 0) tot += ce - cs; cs = s; ce = e; } else ce = Math.max(ce, e); }
    if (ce >= 0) tot += ce - cs; out.set(date, tot); }
  return out;
}
const overlaps = (a, others) => a.start_time && a.end_time && others.some(o => o.session_date === a.session_date && o.start_time && o.end_time && tm(a.start_time) < tm(o.end_time) && tm(o.start_time) < tm(a.end_time));
function streaks(bd, thr, t) {
  const n = s => Math.floor(Date.parse(s + 'T00:00:00Z') / 864e5), days = [...bd].filter(([, m]) => m >= thr).map(([d]) => n(d)).sort((a, b) => a - b);
  let longest = 0, run = 0; days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; longest = Math.max(longest, run); });
  const set = new Set(days); let cur = 0, d = n(t); if (!set.has(d)) d--; while (set.has(d)) { cur++; d--; }
  return { cur, longest, active: days.length };
}
function stats() {
  const bd = byDay(S.sessions), t = today(), wk = mondayOf(t), mo = t.slice(0, 8) + '01';
  const sum = (a, b) => { let x = 0; for (const [d, m] of bd) if (d >= a && d <= b) x += m; return x; };
  return { bd, t, wk, sum, day: bd.get(t) || 0, week: sum(wk, t), month: sum(mo, t), prev: sum(addDays(wk, -7), addDays(wk, -1)), mo };
}

// ---- data ----
async function load() {
  const since = addDays(today(), -800); let rows = [], err = null;
  for (let from = 0; ; from += 1000) {
    const r = await sb.from('study_sessions').select('*').gte('session_date', since).order('session_date', { ascending: false }).order('start_time', { ascending: false, nullsFirst: false }).order('id').range(from, from + 999);
    if (r.error) { err = r.error; break; } rows = rows.concat(r.data); if (r.data.length < 1000) break;
  }
  const [a, c, g] = await Promise.all([sb.from('subjects').select('*').order('name'), sb.from('user_settings').select('*').maybeSingle(), sb.from('study_goals').select('*').order('period_end', { ascending: false })]);
  err = err || a.error || c.error || g.error;
  if (err) toast(err.code === '42P01' || /does not exist/.test(err.message) ? 'Tables missing: run supabase_setup.sql in the Supabase SQL Editor.' : err.message, 1);
  S.subjects = a.data || []; S.sessions = rows; S.settings = c.data || {}; E.goals = g.data || []; S.loaded = true;
  if (window.EXTRA_NOTIFY) EXTRA_NOTIFY();
}
const sub = id => S.subjects.find(s => s.id === id) || { name: 'Unknown', color: '#999' };
const timeStr = s => s.start_time ? `${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}` : 'duration only';

// ---- views ----
const LOGO = '<div class="logo"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M6 19v-5M12 19V9M18 19V5"/></svg></div>';
function authView() {
  const up = authMode === 'up';
  return `<div class="auth">${LOGO}<h1>Worklog</h1><p class="sm" style="margin:0 0 22px">Log your study time, see your progress.</p><div class="card"><form id="auth"><label style="margin-top:0">Email</label><input name="email" type="email" required autocomplete="email">
  <label>Password</label><input name="password" type="password" required minlength="6" autocomplete="${up ? 'new-password' : 'current-password'}">
  <p style="margin:18px 0 0"><button class="pri" style="width:100%;padding:13px">${up ? 'Create account' : 'Log in'}</button></p></form></div>
  <p class="sm" style="margin-top:18px"><a href="#" data-a="mode">${up ? 'I already have an account' : 'Create an account'}</a> · <a href="#" data-a="forgot">Forgot password</a></p></div>`;
}
const recView = () => `<div class="auth">${LOGO}<h1>New password</h1><div class="card"><form id="rec"><label>New password</label><input name="password" type="password" minlength="6" required><p><button class="pri" style="width:100%;padding:13px">Save password</button></p></form></div></div>`;
const progress = (label, v, target) => `<div class="card"><div class="lb">${label}</div><div class="big">${fmt(v)}</div><div class="bar"><i style="width:${target ? Math.min(100, v / target * 100) : 0}%"></i></div><div class="sm">of ${fmt(target)} goal</div></div>`;
const sessRow = (s, actions) => { const q = sub(s.subject_id); return `<div class="row"><span class="dot" style="background:${esc(q.color)}"></span><div class="g"><b>${esc(q.name)}</b> <span class="sm">${s.session_date} · ${timeStr(s)}${s.focus_rating ? ' · focus ' + s.focus_rating + '/5' : ''}</span>${s.notes ? `<div class="sm">${esc(s.notes)}</div>` : ''}</div><b>${fmt(s.duration_minutes)}</b>${actions ? `<button class="gh" data-a="edit" data-id="${s.id}">Edit</button><button class="gh" data-a="del" data-id="${s.id}">Delete</button>` : ''}</div>`; };

function dashView() {
  const c = cfg(), s = stats();
  if (!S.sessions.length) return `<div class="card empty">No sessions yet. Use “Add session” to log what you studied.</div>`;
  const el = Math.round((new Date(s.t + 'T00:00') - new Date(s.wk + 'T00:00')) / 864e5) + 1, avg = s.week / el, pav = s.prev / 7, diff = avg - pav;
  const days = Array.from({ length: 30 }, (_, i) => addDays(s.t, i - 29)), vals = days.map(d => s.bd.get(d) || 0), max = Math.max(60, ...vals);
  const pts = vals.map((v, i) => [i * 600 / 29, 150 - v / max * 140]), line = pts.map(p => p.join(',')).join(' ');
  const th = c.heatmap_thresholds, lvl = m => m ? 1 + th.slice(1).filter(x => m >= x).length : 0;
  const heat = days.map((d, i) => { const l = lvl(vals[i]); return `<div title="${d}: ${fmt(vals[i])}" style="${l ? `background:color-mix(in srgb,var(--ac) ${20 + l * 16}%,var(--l0))` : ''}">${+d.slice(8)}</div>`; }).join('');
  const bySub = {}; S.sessions.filter(x => x.session_date >= s.mo).forEach(x => bySub[x.subject_id] = (bySub[x.subject_id] || 0) + x.duration_minutes);
  const subs = Object.entries(bySub).sort((a, b) => b[1] - a[1]), top = subs[0]?.[1] || 1;
  const st = streaks(s.bd, c.streak_threshold_minutes, s.t);
  return `<div class="grid">${progress('Today', s.day, c.daily_goal_minutes)}${progress('This week', s.week, c.weekly_goal_minutes)}${progress('This month', s.month, c.monthly_goal_minutes)}
  <div class="card"><div class="lb">Daily average this week</div><div class="big">${fmt(avg)}</div><div class="sm ${diff >= 0 ? 'up' : 'dn'}">${diff >= 0 ? '↑' : '↓'} ${fmt(Math.abs(diff))} vs last week’s average</div></div>
  <div class="card"><div class="lb">Streak (days ≥ ${fmt(c.streak_threshold_minutes)})</div><div class="big">${st.cur} day${st.cur === 1 ? '' : 's'}</div><div class="sm">Longest ${st.longest} · ${st.active} qualifying days</div></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))"><div class="card"><h3>Last 30 days</h3><svg viewBox="0 0 600 160" width="100%"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".28"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#tg)" points="0,150 ${line} 600,150"/><polyline fill="none" stroke="var(--ac)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${line}"/>${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="transparent"><title>${days[i]}: ${fmt(vals[i])}</title></circle>`).join('')}</svg></div>
  <div class="card"><h3>Study days</h3><div class="heat">${heat}</div></div>
  <div class="card"><h3>Subjects this month</h3>${subs.map(([id, m]) => `<div class="sm" style="margin-top:8px">${esc(sub(id).name)} · ${fmt(m)}</div><div class="bar"><i style="width:${m / top * 100}%;background:${esc(sub(id).color)}"></i></div>`).join('') || '<div class="empty">Nothing this month.</div>'}</div>
  <div class="card"><h3>Recent sessions</h3>${S.sessions.slice(0, 6).map(x => sessRow(x)).join('')}</div></div>`;
}
const sessView = () => `<div class="card"><h3>Sessions (most recent)</h3>${S.sessions.slice(0, 150).map(x => sessRow(x, 1)).join('') || '<div class="empty">No sessions yet.</div>'}</div>`;
function subjView() {
  const tot = {}; S.sessions.forEach(x => tot[x.subject_id] = (tot[x.subject_id] || 0) + x.duration_minutes);
  return `<div class="card"><h3>Add subject</h3><form id="subf" class="two"><input name="name" placeholder="e.g. Physics" required maxlength="80"><button class="pri">Add subject</button></form></div><div class="card" style="margin-top:14px"><h3>Subjects</h3>
  ${S.subjects.map(x => `<div class="row"><span class="dot" style="background:${esc(x.color)}"></span><div class="g"><b>${esc(x.name)}</b>${x.is_archived ? ' <span class="sm">archived</span>' : ''}<div class="sm">${fmt(tot[x.id] || 0)} recorded</div></div><button class="gh" data-a="arch" data-id="${x.id}">${x.is_archived ? 'Restore' : 'Archive'}</button></div>`).join('') || '<div class="empty">No subjects yet.</div>'}</div>`;
}
function setView() {
  const c = cfg(), h = m => +(m / 60).toFixed(2);
  return `<div class="card" style="max-width:480px"><h3>Goals and streaks (hours)</h3><form id="setf"><label>Daily goal</label><input name="d" type="number" step=".25" min="0" value="${h(c.daily_goal_minutes)}">
  <label>Weekly goal</label><input name="w" type="number" step=".25" min="0" value="${h(c.weekly_goal_minutes)}"><label>Monthly goal</label><input name="m" type="number" step=".25" min="0" value="${h(c.monthly_goal_minutes)}">
  <label>Minimum for a streak day</label><input name="s" type="number" step=".25" min="0" value="${h(c.streak_threshold_minutes)}"><p><button class="pri">Save settings</button></p></form>
  <p class="sm">Signed in as ${esc(user.email)} · version 6</p><button class="gh" data-a="out">Log out</button></div>`;
}
const ICON = { dash: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', sess: '<path d="M4 6h16M4 12h16M4 18h10"/>', subj: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>', goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>', ana: '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>', set: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>' };
function render() {
  const a = $('#app');
  if (!user) return a.innerHTML = authView();
  if (recovery) return a.innerHTML = recView();
  const X = window.EXTRA, T = { dash: ['Dashboard', dashView], cal: ['Calendar', X.cal], sess: ['Sessions', sessView], subj: ['Subjects', subjView], goals: ['Goals', X.goals], ana: ['Analytics', X.ana], set: ['Settings', setView] };
  const tabBtn = ([k, v]) => `<button class="${S.tab === k ? 'on' : ''}" data-a="tab" data-id="${k}"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg><span>${v[0]}</span></button>`;
  const tabs = Object.entries(T).map(tabBtn).join('');
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  a.innerHTML = `<header><div class="brand"><i></i>Worklog</div><nav class="top">${tabs}</nav><button class="pri add" data-a="add">+ Add session</button></header><nav class="tabbar">${tabs}</nav><main><h1 class="lt">${S.tab === 'dash' ? 'Today' : T[S.tab][0]}</h1>${S.tab === 'dash' ? `<div class="subt">${dateStr}</div>` : ''}${S.loaded ? T[S.tab][1]() : '<p class="empty">Loading…</p>'}</main><button class="fab" data-a="add" aria-label="Add session">+</button>`;
}

// ---- session form ----
function openForm(x) {
  x = x || { session_date: today(), entry_type: 'timed' };
  const opts = S.subjects.filter(s => !s.is_archived || s.id === x.subject_id).map(s => `<option value="${s.id}" ${s.id === x.subject_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  const rate = (n, l, v) => `<div><label>${l}</label><select name="${n}"><option value="">–</option>${[1, 2, 3, 4, 5].map(i => `<option ${v === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div>`;
  const dm = x.duration_minutes || 0;
  $('#dlg').innerHTML = `<form id="sf"><h3 style="margin-top:0">${x.id ? 'Edit' : 'Add'} session</h3><div class="two"><div><label>Date</label><input name="date" type="date" max="${today()}" value="${x.session_date}" required></div>
  <div><label>Subject</label><select name="sub">${opts}<option value="__new" ${S.subjects.length ? '' : 'selected'}>+ New subject…</option></select></div></div>
  <input name="newsub" placeholder="New subject name" maxlength="80" style="margin-top:8px;display:none"><label>Entry</label><select name="mode"><option value="timed">Start and end time</option><option value="duration" ${x.entry_type === 'duration' ? 'selected' : ''}>Duration only</option></select>
  <div class="two" data-m="timed"><div><label>Start</label><input name="st" type="time" value="${x.start_time ? x.start_time.slice(0, 5) : ''}"></div><div><label>End</label><input name="en" type="time" value="${x.end_time ? x.end_time.slice(0, 5) : ''}"></div></div>
  <div class="two" data-m="duration"><div><label>Hours</label><input name="h" type="number" min="0" max="24" value="${Math.floor(dm / 60)}"></div><div><label>Minutes</label><input name="m" type="number" min="0" max="59" value="${dm % 60}"></div></div>
  <p class="big" id="prev" style="font-size:18px;margin:10px 0 0"></p><label>Notes</label><textarea name="notes" rows="2">${esc(x.notes || '')}</textarea>
  <div class="three">${rate('foc', 'Focus', x.focus_rating)}${rate('pro', 'Productivity', x.productivity_rating)}${rate('dif', 'Difficulty', x.difficulty_rating)}</div>
  <p style="text-align:right"><button type="button" class="gh" data-a="close">Cancel</button> <button class="pri" id="save">Save</button></p></form>`;
  const f = $('#sf'), dur = () => f.mode.value === 'timed' ? (f.st.value && f.en.value ? tm(f.en.value) - tm(f.st.value) : null) : (+f.h.value || 0) * 60 + (+f.m.value || 0);
  const sync = () => { f.querySelectorAll('[data-m]').forEach(e => e.style.display = e.dataset.m === f.mode.value ? '' : 'none'); f.newsub.style.display = f.sub.value === '__new' ? '' : 'none';
    const d = dur(); $('#prev').textContent = d == null ? 'Duration: –' : d <= 0 ? 'End must be after start' : 'Duration: ' + fmt(d); };
  f.oninput = sync; sync();
  f.onsubmit = async e => {
    e.preventDefault(); const d = dur(); if (busy) return;
    if (!d || d <= 0 || d > 1440) return toast('Enter a duration between 1 minute and 24 hours.', 1);
    const timed = f.mode.value === 'timed', row = { session_date: f.date.value, start_time: timed ? f.st.value : null, end_time: timed ? f.en.value : null };
    if (overlaps(row, S.sessions.filter(s => s.id !== x.id)) && !confirm('This overlaps another session that day. Overlapping time is only counted once. Save anyway?')) return;
    busy = true; $('#save').disabled = true;
    try {
      let sid = f.sub.value;
      if (sid === '__new') { const name = f.newsub.value.trim(); if (!name) throw new Error('Enter a subject name.');
        const r = await sb.from('subjects').insert({ name, color: PAL[S.subjects.length % PAL.length] }).select().single(); if (r.error) throw r.error; sid = r.data.id; }
      const p = { ...row, subject_id: sid, duration_minutes: d, entry_type: timed ? 'timed' : 'duration', notes: f.notes.value.trim() || null,
        focus_rating: +f.foc.value || null, productivity_rating: +f.pro.value || null, difficulty_rating: +f.dif.value || null };
      const r = x.id ? await sb.from('study_sessions').update(p).eq('id', x.id) : await sb.from('study_sessions').insert({ id: crypto.randomUUID(), ...p });
      if (r.error) throw r.error;
      $('#dlg').close(); await load(); render(); toast('Saved');
    } catch (err) { toast(err.message, 1); } finally { busy = false; const b = $('#save'); if (b) b.disabled = false; }  // form stays open with input intact on error
  };
  if (!$('#dlg').open) $('#dlg').showModal();
}

// ---- events ----
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]'); if (!el) return; e.preventDefault(); const id = el.dataset.id, a = el.dataset.a;
  if (a === 'tab') { S.tab = id; render(); }
  else if (a === 'add') openForm();
  else if (a === 'close') $('#dlg').close();
  else if (a === 'edit') openForm(S.sessions.find(s => s.id === id));
  else if (a === 'del') { if (!confirm('Delete this session? This cannot be undone.')) return; const r = await sb.from('study_sessions').delete().eq('id', id); r.error ? toast(r.error.message, 1) : (await load(), render(), $('#dlg').close(), toast('Deleted')); }
  else if (a === 'arch') { const s = S.subjects.find(x => x.id === id), r = await sb.from('subjects').update({ is_archived: !s.is_archived }).eq('id', id); r.error ? toast(r.error.message, 1) : (await load(), render()); }
  else if (a === 'out') await sb.auth.signOut();
  else if (a === 'mode') { authMode = authMode === 'in' ? 'up' : 'in'; render(); }
  else if (a === 'forgot') { const em = prompt('Email for the reset link:'); if (em) { const r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }); toast(r.error ? r.error.message : 'Check your email for a reset link.', !!r.error); } }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!['auth', 'rec', 'subf', 'setf'].includes(f.id)) return; e.preventDefault();
  if (f.id === 'auth') { const cr = { email: f.email.value, password: f.password.value };
    const r = authMode === 'up' ? await sb.auth.signUp({ ...cr, options: { emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword(cr);
    if (r.error) toast(r.error.message, 1); else if (authMode === 'up' && !r.data.session) toast('Account created. Check your email to confirm, then log in.'); }
  if (f.id === 'rec') { const r = await sb.auth.updateUser({ password: f.password.value }); if (r.error) toast(r.error.message, 1); else { recovery = false; toast('Password updated'); await load(); render(); } }
  if (f.id === 'subf') { const r = await sb.from('subjects').insert({ name: f.name.value.trim(), color: PAL[S.subjects.length % PAL.length] }); r.error ? toast(r.error.message.includes('duplicate') ? 'That subject already exists.' : r.error.message, 1) : (await load(), render(), toast('Subject added')); }
  if (f.id === 'setf') { const m = v => Math.round(+v * 60), r = await sb.from('user_settings').upsert({ user_id: user.id, daily_goal_minutes: m(f.d.value), weekly_goal_minutes: m(f.w.value), monthly_goal_minutes: m(f.m.value), streak_threshold_minutes: m(f.s.value) });
    r.error ? toast(r.error.message, 1) : (await load(), render(), toast('Settings saved')); }
});

// ---- boot ----
async function boot() { if (user && !S.loaded) await load(); if (!user) S.loaded = false; render(); }
if (!C.SUPABASE_URL || C.SUPABASE_URL.includes('PASTE') || !C.SUPABASE_KEY || C.SUPABASE_KEY.includes('PASTE')) {
  $('#app').innerHTML = '<div class="auth"><h2>Configuration error</h2><p>The Supabase connection is missing from worklog.js.</p></div>';
} else {
  sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY);
  sb.auth.onAuthStateChange((ev, ses) => { if (ev === 'TOKEN_REFRESHED') return; user = ses?.user || null; if (ev === 'PASSWORD_RECOVERY') recovery = true; setTimeout(boot, 0); });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
