// Calendar, Goals, Analytics. Uses helpers from app.js at call time (byDay, streaks, stats, sessRow, openForm...).
const E = { cal: null, yr: 'cur', rng: 90, subf: '', goals: [], ss: '', sq: '', so: 'new' };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], wdi = d => (new Date(d + 'T00:00').getDay() + 6) % 7;
const lvlOf = m => m ? 1 + cfg().heatmap_thresholds.slice(1).filter(x => m >= x).length : 0;
const shade = l => l ? `color-mix(in srgb,var(--ac) ${20 + l * 16}%,var(--l0))` : 'var(--l0)';
const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
const fs = m => m >= 60 ? `${+(m / 60).toFixed(1)}h` : `${Math.round(m)}m`;
const sumRange = (bd, a, b) => { let x = 0; for (const [d, m] of bd) if (d >= a && d <= b) x += m; return x; };

// ---- Calendar ----
function calView() {
  E.cal ||= today().slice(0, 8) + '01';
  const s = stats(), cnt = {}; S.sessions.forEach(x => cnt[x.session_date] = (cnt[x.session_date] || 0) + 1);
  const cells = Array.from({ length: 42 }, (_, i) => { const d = addDays(mondayOf(E.cal), i), m = s.bd.get(d) || 0, inM = d.slice(0, 7) === E.cal.slice(0, 7);
    return `<button data-x="day" data-id="${d}" style="background:${shade(lvlOf(m))};opacity:${inM ? 1 : .45};border:1px solid ${d === s.t ? 'var(--ac)' : 'var(--bd)'};border-radius:14px;padding:8px;min-height:64px;text-align:left;cursor:pointer;color:var(--tx);overflow:hidden"><div class="sm" style="color:inherit">${+d.slice(8)}</div><b class="cm">${m ? fs(m) : ''}</b>${cnt[d] ? `<div class="sm cnt" style="color:inherit;font-size:11px">${cnt[d]} session${cnt[d] > 1 ? 's' : ''}</div>` : ''}</button>`; });
  const title = new Date(E.cal + 'T00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  return `<div class="card"><div class="row" style="border:0"><button class="gh" data-x="cprev">←</button><b class="g" style="text-align:center">${title}</b><button class="gh" data-x="cnext">→</button><button class="gh" data-x="ctoday">Today</button></div>
  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${Array.from({ length: 7 }, (_, i) => DOW[(P.weekStart + i) % 7]).map(d => `<div class="sm" style="text-align:center">${d}</div>`).join('')}${cells.join('')}</div></div>`;
}
function openDay(d) {
  const list = S.sessions.filter(x => x.session_date === d), by = {}; list.forEach(x => by[x.subject_id] = (by[x.subject_id] || 0) + x.duration_minutes);
  $('#dlg').innerHTML = `<h3 style="margin-top:0">${fd(d)}</h3><div class="big">${fmt(byDay(list).get(d) || 0)}</div><div class="sm">${Object.entries(by).map(([k, v]) => esc(sub(k).name) + ' ' + fmt(v)).join(' · ')}</div>
  <div style="margin-top:10px">${list.map(x => sessRow(x, 1)).join('') || '<div class="empty">No sessions this day.</div>'}</div><p style="text-align:right">${list.length ? `<button class="gh danger" data-x="delday" data-id="${d}">Delete day</button> ` : ''}<button class="gh" data-a="close">Close</button> <button class="pri" data-x="addon" data-id="${d}">+ Add session</button></p>`;
  if (!$('#dlg').open) $('#dlg').showModal();
}

// ---- Goals ----
const goalProg = g => { let t = 0; byDay(S.sessions.filter(x => x.session_date >= g.period_start && x.session_date <= g.period_end && (!g.subject_id || x.subject_id === g.subject_id))).forEach(v => t += v); return t; };
function goalsView() {
  const t = today();
  return `<div class="card"><div class="row" style="border:0"><h3 class="g" style="margin:0">Goals</h3><button class="pri" data-x="goalnew">+ New goal</button></div>${E.goals.map(g => { const p = goalProg(g), pc = Math.min(100, p / g.target_minutes * 100);
    return `<div class="row" style="display:block"><div style="display:flex;gap:8px"><b class="g">${esc(g.name)}</b><button class="gh" data-x="goaldel" data-id="${g.id}">Delete</button></div><div class="sm">${meta(g.goal_type[0].toUpperCase() + g.goal_type.slice(1), g.subject_id ? esc(sub(g.subject_id).name) : '', fd(g.period_start) + ' – ' + fd(g.period_end), g.period_end < t ? 'Ended' : '')}</div>${bar('g' + g.id, pc)}<div class="sm">${meta(fmt(p) + ' of ' + fmt(g.target_minutes), Math.round(pc) + '%', p >= g.target_minutes ? 'Completed' : fmt(g.target_minutes - p) + ' left')}</div></div>`; }).join('') || '<div class="empty">No goals yet. Create one for a week, a month, or a subject.</div>'}</div>`;
}
function openGoal() {
  $('#dlg').innerHTML = `<form id="goalf"><h3 style="margin-top:0">New goal</h3><label>Name</label><input name="n" required maxlength="80"><div class="two"><div><label>Type</label><select name="t">${opt('daily', 'Daily')}${opt('weekly', 'Weekly', 'weekly')}${opt('monthly', 'Monthly')}${opt('custom', 'Custom range')}</select></div><div><label>Target (hours)</label><input name="h" type="number" step=".25" min=".25" required></div></div>
  <label>Subject (optional)</label><select name="s"><option value="">All subjects</option>${S.subjects.filter(x => !x.is_archived).map(x => opt(x.id, esc(x.name))).join('')}</select>
  <div class="two"><div><label>Start date</label><input name="a" type="date" value="${today()}" required></div><div><label>End date (custom only)</label><input name="b" type="date" value="${today()}"></div></div>
  <p style="text-align:right"><button type="button" class="gh" data-a="close">Cancel</button> <button class="pri">Save goal</button></p></form>`; if (!$('#dlg').open) $('#dlg').showModal();
}
window.EXTRA_NOTIFY = () => { if (!P.goalAlerts) return; try { const seen = JSON.parse(localStorage.getItem('wl_done') || '[]'), fresh = E.goals.filter(g => !seen.includes(g.id) && goalProg(g) >= g.target_minutes);
  if (fresh.length) { localStorage.setItem('wl_done', JSON.stringify([...seen, ...fresh.map(g => g.id)])); setTimeout(() => toast('Goal completed: ' + fresh.map(g => g.name).join(', ')), 600); } } catch { } };

// ---- Analytics ----
function anaList() { const t = today(), from = E.rng === 'all' ? '0000-00-00' : addDays(t, -(+E.rng) + 1), all = S.sessions.filter(x => !E.subf || x.subject_id === E.subf); return { t, from, all, list: all.filter(x => x.session_date >= from) }; }
function yearHeat(abd) {
  const t = today(), y = +t.slice(0, 4); let a, b;
  if (E.yr === 'cur') { a = y + '-01-01'; b = t; } else if (E.yr === 'prev') { a = (y - 1) + '-01-01'; b = (y - 1) + '-12-31'; } else { a = addDays(t, -364); b = t; }
  const g0 = mondayOf(a), weeks = Math.ceil((Math.round((new Date(b + 'T00:00') - new Date(g0 + 'T00:00')) / 864e5) + 1) / 7); let cells = '', lab = '', lm = '', tot = 0; const hit = new Map();
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) { const day = addDays(g0, w * 7 + d), m = abd.get(day) || 0;
    if (d === 0) { const mm = (day < a ? a : day).slice(0, 7); if (mm !== lm) { lm = mm; lab += `<text x="${28 + w * 16}" y="12" font-size="10" fill="var(--mu)">${new Date(mm + '-01T00:00').toLocaleDateString(undefined, { month: 'short' })}</text>`; } }
    if (day < a || day > b) continue; if (m) { tot += m; hit.set(day, m); }
    cells += `<rect data-x="day" data-id="${day}" x="${28 + w * 16}" y="${20 + d * 16}" width="13" height="13" rx="3" style="fill:${shade(lvlOf(m))};cursor:pointer"><title>${day}: ${fmt(m)}</title></rect>`; }
  const st = streaks(hit, cfg().streak_threshold_minutes, b);
  return `<div style="overflow-x:auto"><svg width="${28 + weeks * 16}" height="${20 + 7 * 16}">${lab}${[0, 2, 4].map(d => `<text x="0" y="${31 + d * 16}" font-size="10" fill="var(--mu)">${DOW[(P.weekStart + d) % 7]}</text>`).join('')}${cells}</svg></div>
  <div class="sm" style="margin-top:6px">${meta(fmt(tot) + ' total', hit.size + ' active days', (hit.size ? fmt(tot / hit.size) : '0h 0m') + ' per active day', 'longest streak ' + st.longest + ' days')}</div>`;
}
function anaView() {
  const { t, from, all, list } = anaList(), abd = byDay(all), bd = byDay(list);
  const filters = `<div class="card" style="margin-bottom:14px"><div class="three"><div><label>Range</label><select data-f="rng">${opt(30, 'Last 30 days', E.rng)}${opt(90, 'Last 90 days', E.rng)}${opt(365, 'Last 12 months', E.rng)}${opt('all', 'All data', E.rng)}</select></div>
  <div><label>Subject</label><select data-f="subf"><option value="">All subjects</option>${S.subjects.map(x => opt(x.id, esc(x.name), E.subf)).join('')}</select></div><div><label>Export</label><button class="gh" style="width:100%;padding:8px" data-x="csv">Download CSV</button></div></div></div>`;
  const heat = `<div class="card" style="margin-bottom:14px"><div class="row" style="border:0"><h3 class="g" style="margin:0">Study heatmap</h3><select data-f="yr" style="width:auto">${opt('cur', 'This year', E.yr)}${opt('prev', 'Last year', E.yr)}${opt('12m', 'Last 12 months', E.yr)}</select></div>${yearHeat(abd)}</div>`;
  if (!list.length) return filters + heat + '<div class="card empty">No sessions in this range.</div>';
  const mins = [...bd.values()], total = mins.reduce((a, b) => a + b, 0), durs = list.map(x => x.duration_minutes).sort((a, b) => a - b), n = durs.length, med = (durs[Math.floor((n - 1) / 2)] + durs[Math.ceil((n - 1) / 2)]) / 2;
  const first = E.rng === 'all' ? list[list.length - 1].session_date : from, daysN = Math.round((new Date(t + 'T00:00') - new Date(first + 'T00:00')) / 864e5) + 1;
  const stat = (l, v) => `<div class="card"><div class="lb">${l}</div><div class="big" style="font-size:${String(v).length > 12 ? 16 : 21}px;white-space:nowrap">${v}</div></div>`, best = [...bd].sort((a, b) => b[1] - a[1])[0];
  const sm = (a, b) => sumRange(abd, a, b), y = +t.slice(0, 4), wk = mondayOf(t), mo = t.slice(0, 8) + '01', pm = iso(new Date(+t.slice(0, 4), +t.slice(5, 7) - 2, 1));
  const cmp = (l, a, b, prev) => { const d = a - b; return `<div class="row"><div class="g"><div class="tl">${l}</div><div class="sm">vs ${fmt(b)} ${prev}</div></div><div class="cr"><b class="dur">${fmt(a)}</b><span class="chip ${d >= 0 ? 'up' : 'dn'}">${b ? (d >= 0 ? '↑ ' : '↓ ') + Math.abs(Math.round(d / b * 100)) + '%' : 'New'}</span></div></div>`; };
  const sums = Array(7).fill(0), ns = Array(7).fill(0); for (let d = first; d <= t; d = addDays(d, 1)) { const w = wdi(d); sums[w] += bd.get(d) || 0; ns[w]++; }
  const wavg = sums.map((v, i) => ns[i] ? v / ns[i] : 0), mx = Math.max(1, ...wavg), pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; return [(130 + r * Math.cos(a)).toFixed(1), (130 + r * Math.sin(a)).toFixed(1)]; };
  const radar = `<svg viewBox="0 0 260 260" style="width:100%;max-width:300px"><polygon points="${WD.map((_, i) => pt(i, 90)).join(' ')}" fill="none" stroke="var(--bd)"/><polygon points="${WD.map((_, i) => pt(i, 45)).join(' ')}" fill="none" stroke="var(--bd)"/><polygon fill="var(--ac)" fill-opacity=".25" stroke="var(--ac)" stroke-width="2" points="${wavg.map((v, i) => pt(i, v / mx * 90)).join(' ')}"/>${WD.map((w, i) => { const p = pt(i, 108); return `<text x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="var(--mu)">${w}</text>`; }).join('')}</svg>`;
  const hr = Array(24).fill(0); list.filter(x => x.start_time).forEach(x => { let a = tm(x.start_time); const e = tm(x.end_time); while (a < e) { const h = Math.floor(a / 60), nx = Math.min(e, (h + 1) * 60); hr[h] += nx - a; a = nx; } });
  const hm = Math.max(1, ...hr), hrT = hr.reduce((a, b) => a + b, 0), part = (a, b) => hrT ? Math.round(hr.slice(a, b).reduce((x, y) => x + y, 0) / hrT * 100) + '%' : '–';
  const hrSvg = `<svg viewBox="0 0 480 110" style="width:100%">${hr.map((v, i) => `<rect x="${i * 20 + 2}" y="${90 - v / hm * 85}" width="16" height="${v / hm * 85}" rx="3" fill="var(--ac)"><title>${i}:00 · ${fmt(v)}</title></rect>`).join('')}${[0, 6, 12, 18].map(h => `<text x="${h * 20 + 2}" y="107" font-size="13" fill="var(--mu)">${h}:00</text>`).join('')}</svg>`;
  const wkd = (a, b) => { const s = sums.slice(a, b).reduce((p, q) => p + q, 0), c = ns.slice(a, b).reduce((p, q) => p + q, 0); return c ? fmt(s / c) : '–'; };
  const rated = (k) => { const g = {}; list.filter(x => x[k]).forEach(x => (g[wdi(x.session_date)] ||= []).push(x[k])); return { n: list.filter(x => x[k]).length, top: Object.entries(g).filter(([, v]) => v.length >= 2).map(([w, v]) => [WD[w], v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => b[1] - a[1])[0] }; };
  const fi = rated('focus_rating'), pi = rated('productivity_rating'), avgOf = (l, k) => { const v = l.map(x => x[k]).filter(Boolean); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '–'; };
  const insights = [fi.n >= 5 && fi.top && `Your average focus was highest on ${fi.top[0]}s (${fi.top[1].toFixed(1)}/5).`, pi.n >= 5 && pi.top && `Your average productivity was highest on ${pi.top[0]}s (${pi.top[1].toFixed(1)}/5).`].filter(Boolean);
  const bySub = {}; list.forEach(x => { const o = bySub[x.subject_id] ||= { m: 0, n: 0, l: [] }; o.m += x.duration_minutes; o.n++; o.l.push(x); }); const rows = Object.entries(bySub).sort((a, b) => b[1].m - a[1].m), raw = rows.reduce((a, [, o]) => a + o.m, 0);
  const grp = f => { const g = {}; for (const [d, m] of abd) g[f(d)] = (g[f(d)] || 0) + m; return Math.max(0, ...Object.values(g)); };
  const longest = all.reduce((a, x) => x.duration_minutes > a ? x.duration_minutes : a, 0);
  return filters + heat + `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">${stat('Total', fmt(total))}${stat('Avg per day (active)', fmt(total / mins.length))}${stat('Avg per day (all days)', fmt(total / daysN))}${stat('Sessions', n)}${stat('Avg session', fmt(durs.reduce((a, b) => a + b, 0) / n))}${stat('Median session', fmt(med))}${stat('Longest / shortest', fmt(durs[n - 1]) + ' / ' + fmt(durs[0]))}${stat('Best day', fmt(best[1]) + ' · ' + best[0].slice(5))}${stat('Active days', mins.length + ' of ' + daysN)}${stat('Avg focus / prod. / diff.', avgOf(list, 'focus_rating') + ' / ' + avgOf(list, 'productivity_rating') + ' / ' + avgOf(list, 'difficulty_rating'))}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))"><div class="card"><h3>Comparisons</h3>${cmp('This week', sm(wk, t), sm(addDays(wk, -7), addDays(wk, -1)), 'last week')}${cmp('This month', sm(mo, t), sm(pm, addDays(mo, -1)), 'last month')}${cmp('This year', sm(y + '-01-01', t), sm((y - 1) + '-01-01', (y - 1) + '-12-31'), 'last year')}</div>
  <div class="card"><h3>Average by weekday</h3><div style="text-align:center">${radar}</div><div class="sm">${meta('Weekdays ' + wkd(0, 5) + ' avg', 'Weekends ' + wkd(5, 7) + ' avg')}</div></div>
  <div class="card"><h3>Time of day</h3>${hrT ? hrSvg + `<div class="chips">${[['Morning', part(0, 12)], ['Afternoon', part(12, 17)], ['Evening', part(17, 24)]].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div><div class="sm" style="margin-top:10px">${meta('Most active around ' + t12(hr.indexOf(Math.max(...hr)) + ':00'), 'Duration-only sessions excluded')}</div>` : '<div class="empty">Log sessions with start and end times to see this.</div>'}</div>
  <div class="card"><h3>Subjects</h3>${rows.map(([id, o]) => `<div class="row"><span class="dot" style="background:${esc(sub(id).color)}"></span><div class="g"><b>${esc(sub(id).name)}</b><div class="sm">${meta(o.n + ' sessions', 'productivity ' + avgOf(o.l, 'productivity_rating'))}</div></div><b>${fmt(o.m)}</b><span class="sm">${Math.round(o.m / raw * 100)}%</span></div>`).join('')}</div>
  <div class="card"><h3>Personal records</h3>${[['Best day', fmt(grp(d => d))], ['Best week', fmt(grp(d => mondayOf(d)))], ['Best month', fmt(grp(d => d.slice(0, 7)))], ['Longest streak', streaks(abd, cfg().streak_threshold_minutes, t).longest + ' days'], ['Longest session', fmt(longest)], ['Most studied subject', rows.length ? esc(sub(rows[0][0]).name) : '–'], ['Least studied subject', rows.length ? esc(sub(rows[rows.length - 1][0]).name) : '–']].map(([a, b]) => `<div class="row"><div class="g">${a}</div><b>${b}</b></div>`).join('')}</div>
  <div class="card"><h3>Insights</h3>${insights.map(i => `<p>${i}</p>`).join('') || '<div class="empty">Rate at least 5 sessions on 2+ days of the same weekday to unlock insights.</div>'}</div></div>`;
}
window.EXTRA = { cal: calView, goals: goalsView, ana: anaView };

// ---- events ----
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-x]'); if (!el) return; const k = el.dataset.x, id = el.dataset.id;
  if (k === 'cprev' || k === 'cnext') { const d = new Date(E.cal + 'T00:00'); E.cal = iso(new Date(d.getFullYear(), d.getMonth() + (k === 'cnext' ? 1 : -1), 1)); render(); }
  else if (k === 'ctoday') { E.cal = today().slice(0, 8) + '01'; render(); }
  else if (k === 'day') openDay(id);
  else if (k === 'addon') openForm({ session_date: id, entry_type: 'timed' });
  else if (k === 'delday') { const n = S.sessions.filter(x => x.session_date === id).length; if (!ask(`Delete all ${n} session${n > 1 ? 's' : ''} on ${id}? This cannot be undone.`)) return;
    const r = await sb.from('study_sessions').delete().eq('session_date', id); r.error ? toast(r.error.message, 1) : ($('#dlg').close(), await load(), render(), toast('Day deleted')); }
  else if (k === 'goalnew') openGoal();
  else if (k === 'goaldel') { if (!ask('Delete this goal?')) return; const r = await sb.from('study_goals').delete().eq('id', id); r.error ? toast(r.error.message, 1) : (await load(), render(), toast('Goal deleted')); }
  else if (k === 'csv' || k === 'csvall') { const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`, list = k === 'csv' ? anaList().list : S.sessions;
    const csv = ['date,subject,start,end,duration_minutes,focus,productivity,difficulty,notes', ...list.map(x => [x.session_date, sub(x.subject_id).name, x.start_time?.slice(0, 5), x.end_time?.slice(0, 5), x.duration_minutes, x.focus_rating, x.productivity_rating, x.difficulty_rating, x.notes].map(q).join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'worklog-sessions.csv'; a.click(); }
});
document.addEventListener('change', e => { const k = e.target.dataset?.f; if (k) { E[k] = e.target.value; render(); } });
document.addEventListener('submit', async e => {
  const f = e.target; if (f.id !== 'goalf') return; e.preventDefault(); let a = f.a.value, b = f.b.value; const t = f.t.value;
  if (t === 'daily') b = a; else if (t === 'weekly') { a = mondayOf(a); b = addDays(a, 6); } else if (t === 'monthly') { a = a.slice(0, 8) + '01'; b = iso(new Date(+a.slice(0, 4), +a.slice(5, 7), 0)); }
  if (b < a) return toast('End date must be on or after the start date.', 1);
  const r = await sb.from('study_goals').insert({ name: f.n.value.trim(), goal_type: t, target_minutes: Math.round(+f.h.value * 60), subject_id: f.s.value || null, period_start: a, period_end: b });
  if (r.error) return toast(r.error.message, 1); $('#dlg').close(); await load(); render(); toast('Goal added');
});
