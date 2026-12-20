// Supabase connection. The publishable key is designed to be public; Row Level Security protects each user's data.
const C = { SUPABASE_URL: 'https://jhyvnelznwrdgpunxvlc.supabase.co', SUPABASE_KEY: 'sb_publishable_rJSBl7V6IH-OKlY2dB_8IQ_jjnA-r-f' }, $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PAL = ['#10A77A', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6', '#EC4899', '#64748B'];
const DEF = { daily_goal_minutes: 360, weekly_goal_minutes: 2520, monthly_goal_minutes: 10800, streak_threshold_minutes: 120, heatmap_thresholds: [0, 120, 240, 360, 480] };
const PD = { theme: 'system', accent: '#10A77A', size: 100, density: 'cozy', radius: 'round', motion: 'full', countup: true, weekStart: 1, timeFmt: '12h', dateFmt: 'DMY', durFmt: 'hm',
  goalAlerts: true, w_goals: true, w_avg: true, w_streak: true, w_trend: true, w_heat: true, w_subj: true, w_recent: true, trendDays: 30, heatDays: 30, recentN: 6,
  defMode: 'timed', defMins: 60, showFocus: true, showProd: true, showDiff: true, showNotes: true, allowFuture: false, warnOverlap: true, confirmDel: true, bg: '', card: '', txt: '', glow: false, glowColor: '', glowSize: 320, glowIntensity: 22, glowSoft: 70, glowLag: 80, glowBlend: 'screen', glowPulse: false, glowTouch: false };
const ACC = ['#10A77A', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#EF4444', '#14B8A6', '#64748B'];
let P = { ...PD }; try { P = { ...PD, ...JSON.parse(localStorage.getItem('wl_prefs') || '{}') }; } catch { }
let NV = {}, BW = {};
const ask = m => !P.confirmDel || confirm(m);
const LT = { '--bg': '#F4F5F7', '--card': '#fff', '--elev': '#fff', '--tx': '#14171A', '--mu': '#6B747C', '--bd': 'rgba(20,30,25,.08)', '--fill': 'rgba(60,70,65,.07)', '--l0': '#ECEEF0', '--err': '#D1453B', '--sh': '0 1px 2px rgba(16,24,20,.04),0 12px 32px -16px rgba(16,24,20,.16)' };
const DK = { '--bg': '#000000', '--card': '#0C0D0C', '--elev': '#161817', '--tx': '#F5F7F6', '--mu': '#9AA39E', '--bd': 'rgba(255,255,255,.09)', '--fill': 'rgba(255,255,255,.08)', '--l0': '#1A1D1B', '--err': '#EE6A60', '--sh': '0 1px 0 rgba(255,255,255,.04) inset,0 16px 36px -20px rgba(0,0,0,.9)' };
const isDark = () => P.theme === 'dark' || (P.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
function applyPrefs() {
  const r = document.documentElement, st = r.style, dark = P.theme === 'dark' || (P.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  for (const k in LT) P.theme === 'system' ? st.removeProperty(k) : st.setProperty(k, (dark ? DK : LT)[k]);
  st.colorScheme = P.theme === 'system' ? 'light dark' : dark ? 'dark' : 'light';
  if (P.bg) st.setProperty('--bg', P.bg);
  if (P.card) { st.setProperty('--card', P.card); st.setProperty('--elev', `color-mix(in srgb,${P.card} 90%,#fff)`); }
  if (P.txt) { st.setProperty('--tx', P.txt); st.setProperty('--mu', `color-mix(in srgb,${P.txt} 58%,${P.bg || (dark ? '#000' : '#F4F5F7')})`); }
  if (P.bg || P.card || P.txt) { st.setProperty('--fill', 'color-mix(in srgb,var(--tx) 8%,transparent)'); st.setProperty('--bd', 'color-mix(in srgb,var(--tx) 10%,transparent)'); st.setProperty('--l0', 'color-mix(in srgb,var(--tx) 9%,var(--card))'); }
  st.setProperty('--ac', P.accent); st.setProperty('--ac2', `color-mix(in srgb,${P.accent} 72%,#fff)`);
  st.setProperty('--r', { sharp: '10px', soft: '16px', round: '22px' }[P.radius]); st.zoom = P.size / 100; r.dataset.density = P.density; r.dataset.motion = P.motion; glowUpdate();
}
let G = null, gx = -999, gy = -999, tx = -999, ty = -999, graf = 0;
function glowUpdate() {
  if (!P.glow) { if (G) { G.remove(); G = null; cancelAnimationFrame(graf); } return; }
  if (!G) { G = document.createElement('div'); G.id = 'glow'; document.body.appendChild(G);
    const loop = () => { const k = Math.max(.03, 1 - P.glowLag / 100); gx += (tx - gx) * k; gy += (ty - gy) * k; if (G) G.style.transform = `translate3d(${gx}px,${gy}px,0)`; graf = requestAnimationFrame(loop); }; graf = requestAnimationFrame(loop); }
  const c = P.glowColor || P.accent, z = P.glowSize;
  Object.assign(G.style, { width: z + 'px', height: z + 'px', marginLeft: -z / 2 + 'px', marginTop: -z / 2 + 'px', background: `radial-gradient(circle closest-side,color-mix(in srgb,${c} ${P.glowIntensity}%,transparent),transparent ${P.glowSoft}%)`, mixBlendMode: P.glowBlend, animation: P.glowPulse ? 'gpulse 3.2s ease-in-out infinite' : 'none' });
}
document.addEventListener('pointermove', e => { if (e.pointerType === 'touch' && !P.glowTouch) return; tx = e.clientX; ty = e.clientY; if (gx < -500) { gx = tx; gy = ty; } if (G) G.style.visibility = 'visible'; });
document.addEventListener('mouseout', e => { if (!e.relatedTarget && G) G.style.visibility = 'hidden'; });
document.addEventListener('input', e => { const t = e.target;
  if (t.dataset.pc) { P[t.dataset.pc] = t.value; applyPrefs(); savePrefs(); }
  else if (t.dataset.pr) { P[t.dataset.pr] = +t.value; const v = t.closest('.row').querySelector('.val'); if (v) v.textContent = t.value + (t.dataset.u || ''); applyPrefs(); savePrefs(); } });
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyPrefs); } catch { }
let saveT; function savePrefs() { localStorage.setItem('wl_prefs', JSON.stringify(P)); clearTimeout(saveT);
  saveT = setTimeout(async () => { if (!user) return; const np = { ...(S.settings.notification_preferences || {}), prefs: P }; S.settings.notification_preferences = np;
    const r = await sb.from('user_settings').upsert({ user_id: user.id, notification_preferences: np, theme: P.theme, time_format: P.timeFmt, week_starts_on: P.weekStart }); if (r.error) toast(r.error.message, 1); }, 700); }
function setP(k, v) { P[k] = v; savePrefs(); applyPrefs(); render(); }
async function saveDb(o) { S.settings = { ...S.settings, ...o }; const r = await sb.from('user_settings').upsert({ user_id: user.id, ...o }); r.error ? toast(r.error.message, 1) : (render(), toast('Saved')); }
function tween(el, from, to, f, dur) { cancelAnimationFrame(el._r); const t0 = performance.now(); const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = f(from + (to - from) * e); if (p < 1) el._r = requestAnimationFrame(step); }; el._r = requestAnimationFrame(step); }
function animateUI() {
  const off = P.motion === 'off';
  document.querySelectorAll('[data-bk]').forEach(el => { const w = +el.dataset.w; BW[el.dataset.bk] = w; off ? el.style.width = w + '%' : requestAnimationFrame(() => requestAnimationFrame(() => el.style.width = w + '%')); });
  document.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k, to = +el.dataset.c, f = F[el.dataset.f] || fmt, from = NV[k] ?? 0; NV[k] = to; if (off || !P.countup || from === to) el.textContent = f(to); else tween(el, from, to, f, 1000); });
  document.querySelectorAll('.enter .card').forEach((c, i) => c.style.animationDelay = Math.min(i, 12) * 45 + 'ms');
}
let sb, user = null, recovery = false, authMode = 'in', busy = false, S = { subjects: [], sessions: [], settings: {}, tab: 'dash', loaded: false };

// ---- dates & time (all dates are plain YYYY-MM-DD in the browser's local timezone; weeks start Monday) ----
const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date()), fmt = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return P.durFmt === 'dec' ? `${+(m / 60).toFixed(2)}h` : P.durFmt === 'colon' ? `${h}:${pad(r)}` : `${h}h ${r}m`; };
const fd = d => { const [y, m, dd] = d.split('-'); return P.dateFmt === 'MDY' ? `${m}/${dd}/${y}` : P.dateFmt === 'YMD' ? d : `${dd}/${m}/${y}`; };
const t12 = t => { if (P.timeFmt === '24h') return t.slice(0, 5); let [h, m] = t.split(':'); const a = +h >= 12 ? 'PM' : 'AM'; return `${+h % 12 || 12}:${m} ${a}`; };
const mondayOf = s => addDays(s, -((new Date(s + 'T00:00').getDay() - P.weekStart + 7) % 7));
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
  const sp = S.settings.notification_preferences?.prefs; if (sp) { P = { ...PD, ...sp }; localStorage.setItem('wl_prefs', JSON.stringify(P)); applyPrefs(); }
  if (window.EXTRA_NOTIFY) EXTRA_NOTIFY();
}
const scol = c => c === '#10A77A' ? 'var(--ac)' : c;
const sub = id => { const s = S.subjects.find(x => x.id === id) || { name: 'Unknown', color: '#999' }; return { ...s, color: scol(s.color) }; };
const timeStr = s => s.start_time ? `${t12(s.start_time)} – ${t12(s.end_time)}` : 'duration only';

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
const F = { m: v => fmt(v), i: v => Math.round(v), d: v => { v = Math.round(v); return v + ' day' + (v === 1 ? '' : 's'); } };
const nm = (k, v, f = 'm') => `<span data-k="${k}" data-c="${v}" data-f="${f}">${F[f](v)}</span>`;
const bar = (k, pct) => `<div class="bar"><i data-bk="${k}" data-w="${pct}" style="width:${BW[k] ?? 0}%"></i></div>`;
const subWeek = id => { const wk = mondayOf(today()); return S.sessions.filter(x => x.subject_id === id && x.session_date >= wk).reduce((a, x) => a + x.duration_minutes, 0); };
const progress = (label, v, target, k) => `<div class="card"><div class="lb">${label}</div><div class="big">${nm(k, v)}</div>${bar(k, target ? Math.min(100, v / target * 100) : 0)}<div class="sm">of ${fmt(target)} goal${target && v >= target ? ' · ✓ done' : ''}</div></div>`;
const meta = (...p) => p.filter(Boolean).map(x => `<span class="nw">${x}</span>`).join(' · ');
const sessRow = (s, actions) => { const q = sub(s.subject_id); return `<div class="row"><span class="dot" style="background:${esc(q.color)}"></span><div class="g"><div class="tl">${esc(q.name)}</div><div class="sm">${meta(fd(s.session_date), timeStr(s), s.focus_rating ? 'Focus ' + s.focus_rating + '/5' : '')}</div>${s.notes ? `<div class="sm note">${esc(s.notes)}</div>` : ''}</div><b class="dur">${fmt(s.duration_minutes)}</b>${actions ? `<div class="acts"><button class="gh" data-a="edit" data-id="${s.id}">Edit</button><button class="gh danger" data-a="del" data-id="${s.id}">Delete</button></div>` : ''}</div>`; };

function dashView() {
  const c = cfg(), s = stats();
  if (!S.sessions.length) return `<div class="card empty">No sessions yet. Tap + to log what you studied.</div>`;
  const el = Math.round((new Date(s.t + 'T00:00') - new Date(s.wk + 'T00:00')) / 864e5) + 1, avg = s.week / el, diff = avg - s.prev / 7;
  const n = P.trendDays, days = Array.from({ length: n }, (_, i) => addDays(s.t, i - n + 1)), vals = days.map(d => s.bd.get(d) || 0), max = Math.max(60, ...vals);
  const pts = vals.map((v, i) => [i * 600 / (n - 1), 150 - v / max * 140]), line = pts.map(p => p.join(',')).join(' ');
  const th = c.heatmap_thresholds, lvl = m => m ? 1 + th.slice(1).filter(x => m >= x).length : 0, hd = P.heatDays;
  const heat = Array.from({ length: hd }, (_, i) => addDays(s.t, i - hd + 1)).map((d, i) => { const m = s.bd.get(d) || 0, l = lvl(m); return `<div title="${d}: ${fmt(m)}" style="--n:${i};${l ? `background:color-mix(in srgb,var(--ac) ${20 + l * 16}%,var(--l0))` : ''}">${+d.slice(8)}</div>`; }).join('');
  const bySub = {}; S.sessions.filter(x => x.session_date >= s.mo).forEach(x => bySub[x.subject_id] = (bySub[x.subject_id] || 0) + x.duration_minutes);
  const subs = Object.entries(bySub).sort((a, b) => b[1] - a[1]), top = subs[0]?.[1] || 1, st = streaks(s.bd, c.streak_threshold_minutes, s.t);
  const top1 = (P.w_goals ? progress('Today', s.day, c.daily_goal_minutes, 'today') + progress('This week', s.week, c.weekly_goal_minutes, 'week') + progress('This month', s.month, c.monthly_goal_minutes, 'month') : '')
    + (P.w_avg ? `<div class="card"><div class="lb">Daily average this week</div><div class="big">${nm('avg', avg)}</div><div class="sm ${diff >= 0 ? 'up' : 'dn'}">${diff >= 0 ? '↑' : '↓'} ${fmt(Math.abs(diff))} vs last week’s average</div></div>` : '')
    + (P.w_streak ? `<div class="card"><div class="lb">Streak</div><div class="big">${nm('streak', st.cur, 'd')}</div><div class="sm">${meta('Longest ' + st.longest, st.active + ' days of ' + fmt(c.streak_threshold_minutes) + '+')}</div></div>` : '');
  const ch = (P.w_trend ? `<div class="card"><h3>Last ${n} days</h3><svg viewBox="0 0 600 160" width="100%"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".28"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#tg)" points="0,150 ${line} 600,150"/><polyline class="draw" pathLength="1" fill="none" stroke="var(--ac)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="${line}"/>${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="transparent"><title>${days[i]}: ${fmt(vals[i])}</title></circle>`).join('')}</svg></div>` : '')
    + (P.w_heat ? `<div class="card"><h3>Study days · last ${hd}</h3><div class="heat">${heat}</div></div>` : '')
    + (P.w_subj ? `<div class="card"><h3>Subjects this month</h3>${subs.map(([id, m]) => `<div class="sm" style="margin-top:8px">${esc(sub(id).name)} · ${nm('s' + id, m)}</div><div class="bar"><i data-bk="s${id}" data-w="${m / top * 100}" style="width:${BW['s' + id] ?? 0}%;background:${esc(sub(id).color)}"></i></div>`).join('') || '<div class="empty">Nothing this month.</div>'}</div>` : '')
    + (P.w_recent ? `<div class="card"><h3>Recent sessions</h3>${S.sessions.slice(0, P.recentN).map(x => sessRow(x)).join('')}</div>` : '');
  return (top1 ? `<div class="grid">${top1}</div>` : '') + (ch ? `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">${ch}</div>` : '') || '<div class="card empty">All dashboard widgets are hidden. Turn some on in Settings.</div>';
}
function sessView() {
  const q = (E.sq || '').toLowerCase(); let l = S.sessions.filter(x => (!E.ss || x.subject_id === E.ss) && (!q || (x.notes || '').toLowerCase().includes(q) || sub(x.subject_id).name.toLowerCase().includes(q)));
  if (E.so === 'old') l = [...l].reverse(); else if (E.so === 'long') l = [...l].sort((a, b) => b.duration_minutes - a.duration_minutes);
  return `<div class="card"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px"><div><label style="margin-top:0">Subject</label><select data-f="ss"><option value="">All subjects</option>${S.subjects.map(x => `<option value="${x.id}" ${E.ss === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
  <div><label style="margin-top:0">Search</label><input data-f="sq" value="${esc(E.sq || '')}" placeholder="Notes or subject"></div><div><label style="margin-top:0">Sort</label><select data-f="so">${[['new', 'Newest'], ['old', 'Oldest'], ['long', 'Longest']].map(([v, t]) => `<option value="${v}" ${E.so === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  <div class="sm" style="margin:14px 0 4px">${l.length} session${l.length === 1 ? '' : 's'} · ${fmt(l.reduce((a, x) => a + x.duration_minutes, 0))}</div>${l.slice(0, 150).map(x => sessRow(x, 1)).join('') || '<div class="empty">No sessions match.</div>'}</div>`;
}
function subjView() {
  const tot = {}; S.sessions.forEach(x => tot[x.subject_id] = (tot[x.subject_id] || 0) + x.duration_minutes);
  return `<div class="card"><h3>Add subject</h3><form id="subf" class="two"><input name="name" placeholder="e.g. Physics" required maxlength="80"><button class="pri">Add subject</button></form></div><div class="card" style="margin-top:14px"><h3>Subjects</h3>
  ${S.subjects.map(x => `<div class="row"><span class="dot" style="background:${esc(scol(x.color))}"></span><div class="g"><b>${esc(x.name)}</b>${x.is_archived ? ' <span class="sm">archived</span>' : ''}<div class="sm">${meta(fmt(tot[x.id] || 0) + ' recorded', x.weekly_target_minutes ? 'this week ' + fmt(subWeek(x.id)) + ' of ' + fmt(x.weekly_target_minutes) : '')}</div></div><button class="gh" data-a="subedit" data-id="${x.id}">Edit</button><button class="gh" data-a="arch" data-id="${x.id}">${x.is_archived ? 'Restore' : 'Archive'}</button><button class="gh danger" data-a="subdel" data-id="${x.id}">Delete</button></div>`).join('') || '<div class="empty">No subjects yet.</div>'}</div>`;
}
function setView() {
  const c = cfg(), h = m => +(m / 60).toFixed(2);
  const sel = (k, l, o) => `<div class="row"><div class="g">${l}</div><select class="inl" data-p="${k}">${o.map(([v, t]) => `<option value="${v}" ${String(P[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
  const tog = (k, l, sb2) => `<div class="row"><div class="g">${l}${sb2 ? `<div class="sm">${sb2}</div>` : ''}</div><label class="sw"><input type="checkbox" data-p="${k}" ${P[k] ? 'checked' : ''}><i></i></label></div>`;
  const hrs = (k, l) => `<div class="row"><div class="g">${l}</div><input class="inl" style="width:92px" type="number" step=".25" min="0" data-db="${k}" value="${h(c[k])}"></div>`;
  const sec = (t, b) => `<div class="card" style="margin-bottom:16px"><h3>${t}</h3>${b}</div>`, nums = a => a.map(([x]) => [x, x]);
  const o = (arr, f = v => v) => arr.map(v => [v, f(v)]), dk = isDark();
  const pick = (k, l, d, s2, rst = '') => `<div class="row"><div class="g">${l}${s2 ? `<div class="sm">${s2}</div>` : ''}</div><input type="color" class="clr" data-pc="${k}" value="${P[k] || d}"><button class="gh" data-a="setp" data-pk="${k}" data-id="${rst}">Reset</button></div>`;
  const rng = (k, l, mn, mx, stp, u) => `<div class="row"><div class="g">${l}</div><span class="val sm">${P[k]}${u}</span><input class="inl" type="range" data-pr="${k}" data-u="${u}" min="${mn}" max="${mx}" step="${stp}" value="${P[k]}"></div>`;
  return `<div style="max-width:580px">`
  + sec('Appearance', sel('theme', 'Theme', [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]) + `<div class="row"><div class="g">Accent color</div><div class="swatches">${ACC.map(a => `<button class="swatch ${P.accent === a ? 'on' : ''}" data-a="setp" data-pk="accent" data-id="${a}" style="background:${a}" aria-label="Accent ${a}"></button>`).join('')}</div></div>`
    + sel('size', 'Text size', [[90, 'Small'], [100, 'Default'], [110, 'Large'], [120, 'Extra large']]) + sel('density', 'Spacing', [['cozy', 'Comfortable'], ['compact', 'Compact']]) + sel('radius', 'Corners', [['sharp', 'Sharp'], ['soft', 'Soft'], ['round', 'Round']]))
  + sec('Colors', pick('accent', 'Accent', '#10A77A', 'Buttons, charts and highlights', '#10A77A') + pick('bg', 'Background', dk ? '#000000' : '#F4F5F7', 'Page background') + pick('card', 'Cards', dk ? '#0C0D0C' : '#FFFFFF', 'Panels and sheets') + pick('txt', 'Text', dk ? '#F5F7F6' : '#14171A', 'Main text color'))
  + sec('Cursor glow', tog('glow', 'Glow around cursor', 'A soft light that follows your pointer') + pick('glowColor', 'Glow color', P.accent, 'Defaults to your accent') + rng('glowSize', 'Size', 80, 700, 10, 'px') + rng('glowIntensity', 'Brightness', 3, 60, 1, '%') + rng('glowSoft', 'Softness', 30, 100, 1, '%') + rng('glowLag', 'Smoothness', 0, 95, 1, '%')
    + sel('glowBlend', 'Blend', [['screen', 'Light'], ['normal', 'Normal'], ['overlay', 'Overlay'], ['plus-lighter', 'Intense']]) + tog('glowPulse', 'Breathing pulse') + tog('glowTouch', 'Show on touch screens'))
  + sec('Motion', sel('motion', 'Animations', [['full', 'On'], ['off', 'Off']]) + tog('countup', 'Count-up numbers', 'Totals tick up when a screen opens or you log time'))
  + sec('Time and dates', sel('weekStart', 'Week starts on', [[1, 'Monday'], [0, 'Sunday']]) + sel('timeFmt', 'Time format', [['12h', '12-hour'], ['24h', '24-hour']]) + sel('dateFmt', 'Date format', [['DMY', '31/12/2026'], ['MDY', '12/31/2026'], ['YMD', '2026-12-31']]) + sel('durFmt', 'Duration format', [['hm', '2h 30m'], ['dec', '2.5h'], ['colon', '2:30']]))
  + sec('Goals and streaks', hrs('daily_goal_minutes', 'Daily goal (hours)') + hrs('weekly_goal_minutes', 'Weekly goal (hours)') + hrs('monthly_goal_minutes', 'Monthly goal (hours)') + hrs('streak_threshold_minutes', 'Streak day minimum (hours)')
    + `<div class="row"><div class="g">Heatmap levels (hours)<div class="sm">Five increasing values</div></div><input class="inl" style="width:150px" data-th="1" value="${c.heatmap_thresholds.map(h).join(', ')}"></div>` + tog('goalAlerts', 'Goal completion alerts', 'Shown inside the app'))
  + sec('Dashboard', tog('w_goals', 'Goal progress') + tog('w_avg', 'Daily average') + tog('w_streak', 'Streak') + tog('w_trend', 'Trend chart') + tog('w_heat', 'Study days grid') + tog('w_subj', 'Subjects this month') + tog('w_recent', 'Recent sessions')
    + sel('trendDays', 'Trend range', o([14, 30, 60, 90], v => v + ' days')) + sel('heatDays', 'Study days range', o([30, 60, 90], v => v + ' days')) + sel('recentN', 'Recent sessions shown', o([3, 6, 10])))
  + sec('Logging', sel('defMode', 'Default entry', [['timed', 'Start and end time'], ['duration', 'Duration only']]) + sel('defMins', 'Default duration', o([15, 30, 45, 60, 90, 120, 180], v => fmt(v))) + tog('showFocus', 'Focus rating') + tog('showProd', 'Productivity rating') + tog('showDiff', 'Difficulty rating') + tog('showNotes', 'Notes field')
    + tog('allowFuture', 'Allow future dates') + tog('warnOverlap', 'Warn about overlaps') + tog('confirmDel', 'Confirm before deleting'))
  + sec('Data', `<div class="row"><div class="g">Export all sessions<div class="sm">CSV file, opens in Excel or Sheets</div></div><button class="gh" data-x="csvall">Export</button></div>`)
  + sec('Account', `<p class="sm" style="margin-top:0">Signed in as ${esc(user.email)} · version 9</p><button class="gh" data-a="out">Log out</button>`)
  + `<div class="card"><h3>Danger zone</h3><p class="sm" style="margin-top:0">These permanently delete your data and cannot be undone.</p>
  <div class="row"><div class="g">All study sessions<div class="sm">Keeps your subjects and goals</div></div><button class="gh danger" data-a="wipe" data-id="sessions">Delete</button></div>
  <div class="row"><div class="g">Everything<div class="sm">Sessions, goals and subjects</div></div><button class="gh danger" data-a="wipe" data-id="all">Delete all</button></div></div></div>`;
}
const ICON = { dash: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', sess: '<path d="M4 6h16M4 12h16M4 18h10"/>', subj: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>', goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>', ana: '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>', set: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>' };
function render() { renderInner(); S.enter = false; animateUI(); }
function renderInner() {
  const a = $('#app');
  if (!user) return a.innerHTML = authView();
  if (recovery) return a.innerHTML = recView();
  const X = window.EXTRA, T = { dash: ['Dashboard', dashView], cal: ['Calendar', X.cal], sess: ['Sessions', sessView], subj: ['Subjects', subjView], goals: ['Goals', X.goals], ana: ['Analytics', X.ana], set: ['Settings', setView] };
  const tabBtn = ([k, v]) => `<button class="${S.tab === k ? 'on' : ''}" data-a="tab" data-id="${k}"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg><span>${v[0]}</span></button>`;
  const tabs = Object.entries(T).map(tabBtn).join('');
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  a.innerHTML = `<header><div class="brand"><i></i>Worklog</div><nav class="top">${tabs}</nav><button class="pri add" data-a="add">+ Add session</button></header><nav class="tabbar">${tabs}</nav><main class="${S.enter ? 'enter' : ''}"><h1 class="lt">${S.tab === 'dash' ? 'Today' : T[S.tab][0]}</h1>${S.tab === 'dash' ? `<div class="subt">${dateStr}</div>` : ''}${S.loaded ? T[S.tab][1]() : '<div class="sk"></div><div class="sk"></div><div class="sk" style="height:220px"></div>'}</main><button class="fab" data-a="add" aria-label="Add session">+</button>`;
}

// ---- session form ----
function openForm(x) {
  x = x || { session_date: today(), entry_type: P.defMode, duration_minutes: P.defMode === 'duration' ? P.defMins : 0 };
  const opts = S.subjects.filter(s => !s.is_archived || s.id === x.subject_id).map(s => `<option value="${s.id}" ${s.id === x.subject_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  const rate = (n, l, v) => `<div><label>${l}</label><select name="${n}"><option value="">–</option>${[1, 2, 3, 4, 5].map(i => `<option ${v === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div>`;
  const dm = x.duration_minutes || 0;
  $('#dlg').innerHTML = `<form id="sf"><h3 style="margin-top:0">${x.id ? 'Edit' : 'Add'} session</h3><div class="two"><div><label>Date</label><input name="date" type="date" ${P.allowFuture ? '' : `max="${today()}"`} value="${x.session_date}" required></div>
  <div><label>Subject</label><select name="sub">${opts}<option value="__new" ${S.subjects.length ? '' : 'selected'}>+ New subject…</option></select></div></div>
  <input name="newsub" placeholder="New subject name" maxlength="80" style="margin-top:8px;display:none"><label>Entry</label><select name="mode"><option value="timed">Start and end time</option><option value="duration" ${x.entry_type === 'duration' ? 'selected' : ''}>Duration only</option></select>
  <div class="two" data-m="timed"><div><label>Start</label><input name="st" type="time" value="${x.start_time ? x.start_time.slice(0, 5) : ''}"></div><div><label>End</label><input name="en" type="time" value="${x.end_time ? x.end_time.slice(0, 5) : ''}"></div></div>
  <div class="two" data-m="duration"><div><label>Hours</label><input name="h" type="number" min="0" max="24" value="${Math.floor(dm / 60)}"></div><div><label>Minutes</label><input name="m" type="number" min="0" max="59" value="${dm % 60}"></div></div>
  <p class="big" id="prev" style="font-size:18px;margin:10px 0 0"></p>${P.showNotes ? `<label>Notes</label><textarea name="notes" rows="2">${esc(x.notes || '')}</textarea>` : ''}
  <div class="three">${P.showFocus ? rate('foc', 'Focus', x.focus_rating) : ''}${P.showProd ? rate('pro', 'Productivity', x.productivity_rating) : ''}${P.showDiff ? rate('dif', 'Difficulty', x.difficulty_rating) : ''}</div>
  <p style="text-align:right"><button type="button" class="gh" data-a="close">Cancel</button> <button class="pri" id="save">Save</button></p></form>`;
  const f = $('#sf'), dur = () => f.mode.value === 'timed' ? (f.st.value && f.en.value ? tm(f.en.value) - tm(f.st.value) : null) : (+f.h.value || 0) * 60 + (+f.m.value || 0);
  const sync = () => { f.querySelectorAll('[data-m]').forEach(e => e.style.display = e.dataset.m === f.mode.value ? '' : 'none'); f.newsub.style.display = f.sub.value === '__new' ? '' : 'none';
    const d = dur(); const pv = $('#prev'); if (d == null || d <= 0) { pv.textContent = d == null ? 'Duration: –' : 'End must be after start'; pv._v = 0; } else if (pv._v !== d) { tween(pv, pv._v || 0, d, v => 'Duration: ' + fmt(v), 450); pv._v = d; } };
  f.oninput = sync; sync();
  f.onsubmit = async e => {
    e.preventDefault(); const d = dur(); if (busy) return;
    if (!d || d <= 0 || d > 1440) return toast('Enter a duration between 1 minute and 24 hours.', 1);
    const timed = f.mode.value === 'timed', row = { session_date: f.date.value, start_time: timed ? f.st.value : null, end_time: timed ? f.en.value : null };
    if (P.warnOverlap && overlaps(row, S.sessions.filter(s => s.id !== x.id)) && !confirm('This overlaps another session that day. Overlapping time is only counted once. Save anyway?')) return;
    busy = true; $('#save').disabled = true;
    try {
      let sid = f.sub.value;
      if (sid === '__new') { const name = f.newsub.value.trim(); if (!name) throw new Error('Enter a subject name.');
        const r = await sb.from('subjects').insert({ name, color: PAL[S.subjects.length % PAL.length] }).select().single(); if (r.error) throw r.error; sid = r.data.id; }
      const p = { ...row, subject_id: sid, duration_minutes: d, entry_type: timed ? 'timed' : 'duration', ...(f.notes ? { notes: f.notes.value.trim() || null } : {}), ...(f.foc ? { focus_rating: +f.foc.value || null } : {}), ...(f.pro ? { productivity_rating: +f.pro.value || null } : {}), ...(f.dif ? { difficulty_rating: +f.dif.value || null } : {}) };
      const r = x.id ? await sb.from('study_sessions').update(p).eq('id', x.id) : await sb.from('study_sessions').insert({ id: crypto.randomUUID(), ...p });
      if (r.error) throw r.error;
      $('#dlg').close(); await load(); render(); toast(x.id ? 'Session updated' : 'Logged ' + fmt(d) + ' · ' + sub(sid).name);
    } catch (err) { toast(err.message, 1); } finally { busy = false; const b = $('#save'); if (b) b.disabled = false; }  // form stays open with input intact on error
  };
  if (!$('#dlg').open) $('#dlg').showModal();
}

function openSub(id) {
  const x = S.subjects.find(s => s.id === id);
  $('#dlg').innerHTML = `<form id="subedit" data-id="${id}"><h3 style="margin-top:0">Edit subject</h3><label>Name</label><input name="n" value="${esc(x.name)}" required maxlength="80"><label>Description</label><input name="d" value="${esc(x.description || '')}">
  <div class="two"><div><label>Color</label><input name="c" type="color" value="${x.color}" style="padding:4px;height:46px"></div><div><label>Weekly target (hours)</label><input name="w" type="number" step=".25" min="0" value="${x.weekly_target_minutes ? x.weekly_target_minutes / 60 : ''}"></div></div>
  <p style="text-align:right"><button type="button" class="gh" data-a="close">Cancel</button> <button class="pri">Save</button></p></form>`; $('#dlg').showModal();
}
document.addEventListener('change', async e => { const t = e.target;
  if (t.dataset.p) { let v = t.type === 'checkbox' ? t.checked : t.value; if (typeof PD[t.dataset.p] === 'number') v = +v; setP(t.dataset.p, v); }
  else if (t.dataset.db) { const m = Math.round(+t.value * 60); if (m >= 0) saveDb({ [t.dataset.db]: m }); }
  else if (t.dataset.th) { const a = t.value.split(',').map(x => Math.round(parseFloat(x) * 60)); if (a.length !== 5 || a.some(x => !(x >= 0)) || a.some((x, i) => i && x <= a[i - 1])) return toast('Enter 5 increasing hour values, like 0, 2, 4, 6, 8', 1); saveDb({ heatmap_thresholds: a }); } });
// ---- events ----
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]'); if (!el) return; e.preventDefault(); const id = el.dataset.id, a = el.dataset.a;
  if (a === 'tab') { S.tab = id; S.enter = true; NV = {}; BW = {}; window.scrollTo(0, 0); render(); }
  else if (a === 'setp') setP(el.dataset.pk, id);
  else if (a === 'subedit') openSub(id);
  else if (a === 'add') openForm();
  else if (a === 'close') $('#dlg').close();
  else if (a === 'edit') openForm(S.sessions.find(s => s.id === id));
  else if (a === 'del') { if (!ask('Delete this session? This cannot be undone.')) return; const r = await sb.from('study_sessions').delete().eq('id', id); r.error ? toast(r.error.message, 1) : (await load(), render(), $('#dlg').close(), toast('Deleted')); }
  else if (a === 'arch') { const s = S.subjects.find(x => x.id === id), r = await sb.from('subjects').update({ is_archived: !s.is_archived }).eq('id', id); r.error ? toast(r.error.message, 1) : (await load(), render()); }
  else if (a === 'subdel') {
    const s = S.subjects.find(x => x.id === id), c = await sb.from('study_sessions').select('id', { count: 'exact', head: true }).eq('subject_id', id);
    if (c.error) return toast(c.error.message, 1); const n = c.count || 0;
    if (!confirm(`Delete "${s.name}"${n ? ` and its ${n} study session${n > 1 ? 's' : ''}` : ''}? Goals for this subject are deleted too. This cannot be undone.`)) return;
    if (n) { const r = await sb.from('study_sessions').delete().eq('subject_id', id); if (r.error) return toast(r.error.message, 1); }
    if (S.settings.default_subject_id === id) await sb.from('user_settings').update({ default_subject_id: null }).eq('user_id', user.id);
    const r = await sb.from('subjects').delete().eq('id', id); r.error ? toast(r.error.message, 1) : (await load(), render(), toast('Subject deleted'));
  }
  else if (a === 'wipe') {
    const all = id === 'all';
    if (prompt(`This permanently deletes ${all ? 'ALL your sessions, goals and subjects' : 'ALL your study sessions'}. Type DELETE to confirm.`) !== 'DELETE') return toast('Nothing was deleted.');
    const del = t => sb.from(t).delete().not('id', 'is', null);
    let r = await del('study_sessions'); if (r.error) return toast(r.error.message, 1);
    if (all) { await sb.from('user_settings').update({ default_subject_id: null }).eq('user_id', user.id);
      for (const t of ['study_goals', 'subjects']) { r = await del(t); if (r.error) return toast(r.error.message, 1); } }
    await load(); render(); toast('Deleted');
  }
  else if (a === 'out') await sb.auth.signOut();
  else if (a === 'mode') { authMode = authMode === 'in' ? 'up' : 'in'; render(); }
  else if (a === 'forgot') { const em = prompt('Email for the reset link:'); if (em) { const r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }); toast(r.error ? r.error.message : 'Check your email for a reset link.', !!r.error); } }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!['auth', 'rec', 'subf', 'subedit'].includes(f.id)) return; e.preventDefault();
  if (f.id === 'auth') { const cr = { email: f.email.value, password: f.password.value };
    const r = authMode === 'up' ? await sb.auth.signUp({ ...cr, options: { emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword(cr);
    if (r.error) toast(r.error.message, 1); else if (authMode === 'up' && !r.data.session) toast('Account created. Check your email to confirm, then log in.'); }
  if (f.id === 'rec') { const r = await sb.auth.updateUser({ password: f.password.value }); if (r.error) toast(r.error.message, 1); else { recovery = false; toast('Password updated'); await load(); render(); } }
  if (f.id === 'subedit') { const r = await sb.from('subjects').update({ name: f.n.value.trim(), description: f.d.value.trim() || null, color: f.c.value, weekly_target_minutes: f.w.value ? Math.round(+f.w.value * 60) : null }).eq('id', f.dataset.id);
    r.error ? toast(r.error.message.includes('duplicate') ? 'That name is already used.' : r.error.message, 1) : ($('#dlg').close(), await load(), render(), toast('Subject updated')); }
  if (f.id === 'subf') { const r = await sb.from('subjects').insert({ name: f.name.value.trim(), color: PAL[S.subjects.length % PAL.length] }); r.error ? toast(r.error.message.includes('duplicate') ? 'That subject already exists.' : r.error.message, 1) : (await load(), render(), toast('Subject added')); }
  if (f.id === 'setf') { const m = v => Math.round(+v * 60), r = await sb.from('user_settings').upsert({ user_id: user.id, daily_goal_minutes: m(f.d.value), weekly_goal_minutes: m(f.w.value), monthly_goal_minutes: m(f.m.value), streak_threshold_minutes: m(f.s.value) });
    r.error ? toast(r.error.message, 1) : (await load(), render(), toast('Settings saved')); }
});

// ---- boot ----
async function boot() { const first = !S.loaded; if (user && first) await load(); if (!user) S.loaded = false; if (user && first) { S.enter = true; NV = {}; BW = {}; } render(); }
applyPrefs();
if (!C.SUPABASE_URL || C.SUPABASE_URL.includes('PASTE') || !C.SUPABASE_KEY || C.SUPABASE_KEY.includes('PASTE')) {
  $('#app').innerHTML = '<div class="auth"><h2>Configuration error</h2><p>The Supabase connection is missing from worklog.js.</p></div>';
} else {
  sb = supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY);
  sb.auth.onAuthStateChange((ev, ses) => { if (ev === 'TOKEN_REFRESHED') return; user = ses?.user || null; if (ev === 'PASSWORD_RECOVERY') recovery = true; setTimeout(boot, 0); });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
