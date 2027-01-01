'use strict';
/* Remise en forme — Jo et Lori. Données gardées sur l'appareil (localStorage), synchro optionnelle dans sync.js. */

const KEY = 'ref-v1';
const MEALS = [['dej', 'Déjeuner'], ['din', 'Dîner'], ['sou', 'Souper'], ['col', 'Collations']];
const REM_DEF = { meals: false, mealT: { dej: '09:00', din: '13:00', sou: '19:00' },
  water: false, waterEvery: 60, waterFrom: '08:00', waterTo: '20:00',
  waterLog: 'off', waterLogEnd: '21:00', waterLogT: ['12:00', '17:00', '21:00'],
  habits: false, habitsT: '20:30', weigh: false, weighD: 1, weighT: '07:00', weekly: false };

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const nf = (n) => Math.round(n).toLocaleString('fr-CA');
const wf = (n) => n.toLocaleString('fr-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const signed = (n) => (n > 0 ? '−' : n < 0 ? '+' : '') + wf(Math.abs(n));
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const uid = () => Math.random().toString(36).slice(2, 9);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const ICON = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  food: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 9h3zM17 12v9"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  trend: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  minus: '<path d="M5 12h14"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
  watch: '<circle cx="12" cy="12" r="6"/><path d="M12 10v2l1 1M9 6.5 9.5 3h5l.5 3.5M9 17.5l.5 3.5h5l.5-3.5"/>',
  flame: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>',
  sync: '<path d="M20 6v5h-5M4 18v-5h5"/><path d="M6.5 9A7 7 0 0 1 19 11M17.5 15A7 7 0 0 1 5 13"/>',
  save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  drop: '<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z"/>'
};
const svg = (name, size = 22, sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

/* ---------- Données ---------- */
const newProfile = (name) => ({ name, goalCal: 2000, targetW: null, habits: [], favs: [], days: {}, weights: [], calc: {}, t: 0 });
const REST = ['name', 'goalCal', 'targetW', 'waterGoal', 'habits', 'favs', 'combos', 'weights', 'measures', 'duo', 'calc', 'bilan', 'rem', 'gouts', 'noBurn', 'macros', 'gourde'];
const blankDay = () => ({ water: 0, meals: { dej: [], din: [], sou: [], col: [] }, habits: {}, counts: {}, watch: {} });

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.profiles && s.profiles.jo && s.profiles.lori) return s;
  } catch (e) { /* données absentes ou illisibles : on repart à neuf */ }
  return { who: 'jo', profiles: { jo: newProfile('Jo'), lori: newProfile('Lori') } };
}
let S = load();
const ui = { tab: 'home', date: today(), set: false, sec: null, week: null };

/* Horodatage des changements : sert à la synchro pour savoir quelle version est la plus récente. */
const stable = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((r, x) => { r[x] = v[x]; return r; }, {}) : v);
const restStr = (p) => stable(REST.map((k) => p[k] ?? null));
const dayStr = (d) => stable({ ...d, t: undefined });
let PREV = {};
function snapshot() {
  PREV = {};
  for (const k of ['jo', 'lori']) { const p = S.profiles[k]; PREV[k] = { rest: restStr(p), days: {} }; for (const d in p.days) PREV[k].days[d] = dayStr(p.days[d]); }
}
function stamp() {
  const now = Date.now();
  for (const k of ['jo', 'lori']) {
    const p = S.profiles[k], prev = PREV[k] || { days: {} };
    if (restStr(p) !== prev.rest) p.t = now;
    for (const d in p.days) if (dayStr(p.days[d]) !== prev.days[d]) p.days[d].t = now;
  }
}
/* Données d'avant la synchro : ce qui a du contenu passe devant un profil vide. */
for (const k of ['jo', 'lori']) {
  const p = S.profiles[k];
  if (p.t === undefined) p.t = (p.habits.length || p.favs.length || p.weights.length || p.targetW || p.goalCal !== 2000 || p.name !== newProfile(k === 'jo' ? 'Jo' : 'Lori').name) ? 1 : 0;
  for (const d in p.days) if (p.days[d].t === undefined) p.days[d].t = 1;
}
snapshot();
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.error('Sauvegarde impossible', e); } snapshot(); }
function save() { stamp(); saveLocal(); if (typeof syncSoon === 'function') syncSoon(); }

const P = () => S.profiles[S.who];
const waterGoal = (p) => p.waterGoal || 8;
// L'eau se compte en verres de 250 ml. Une gourde (p.gourde, en ml) ajoute son équivalent en verres d'un coup.
const VERRE = 250;
const vf = (n) => (Math.round(n * 10) / 10).toLocaleString('fr-CA', { maximumFractionDigits: 1 });
const litres = (verres) => ((verres * VERRE) / 1000).toLocaleString('fr-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' L';
// Calories actives de la montre ajoutées au budget du jour, sauf si la personne a éteint l'option.
const burnOf = (p, day) => (p.noBurn ? 0 : (day.watch.cal || 0));
function remOf(p) {
  const r = p.rem || {}, t = Array.isArray(r.waterLogT) ? r.waterLogT : [];
  return { ...REM_DEF, ...r, mealT: { ...REM_DEF.mealT, ...(r.mealT || {}) }, waterLogT: REM_DEF.waterLogT.map((d, i) => t[i] || d) };
}
const getDay = (p, d) => p.days[d] || blankDay();
const ensureDay = (p, d) => (p.days[d] = p.days[d] || blankDay());
const eaten = (day) => MEALS.reduce((t, [k]) => t + day.meals[k].reduce((a, it) => a + it.cal, 0), 0);
const sortedW = (p) => [...p.weights].sort((a, b) => a.d.localeCompare(b.d));
function lost(p) { const w = sortedW(p); return w.length > 1 ? w[0].w - w[w.length - 1].w : null; }
/* ---------- Protéines, glucides, lipides ----------
   Chaque aliment peut porter pr / gl / li en grammes. Les cibles se calculent toutes seules, sauf si la personne
   a entré les siennes (p.macros). Repères utilisés : environ 1,4 g de protéines par kg de poids, 30 % des calories
   en lipides, le reste en glucides (dans les fourchettes de Santé Canada : 10-35 %, 20-35 %, 45-65 %). */
const MAC = [['pr', 'Protéines', '#2B3FE0'], ['gl', 'Glucides', '#FF6A1F'], ['li', 'Lipides', '#19C2D6']];
const round5 = (x) => Math.round(x / 5) * 5;
function macroCalc(p) {
  const w = sortedW(p), lb = w.length ? w[w.length - 1].w : (p.bilan && p.bilan.lb) || null, cal = p.goalCal || 2000;
  const pr = lb ? Math.max(60, Math.min(round5(lb * 0.45359 * 1.4), round5((cal * 0.30) / 4))) : round5((cal * 0.20) / 4);
  const li = round5((cal * 0.30) / 9);
  return { pr, li, gl: Math.max(0, round5((cal - pr * 4 - li * 9) / 4)) };
}
const macroGoals = (p) => (p.macros && p.macros.pr > 0 ? p.macros : macroCalc(p));
// Total du jour, plus le nombre d'aliments dont on connaît pas les macros.
function macrosOf(day) {
  const out = { pr: 0, gl: 0, li: 0, miss: 0, n: 0 };
  MEALS.forEach(([k]) => day.meals[k].forEach((it) => {
    out.n++;
    if (MAC.every(([m]) => typeof it[m] !== 'number')) { out.miss++; return; }
    MAC.forEach(([m]) => { out[m] += it[m] || 0; });
  }));
  return out;
}
function macroCard(p, day) {
  const g = macroGoals(p), t = macrosOf(day);
  return `<section class="card macros"><div class="row"><div class="lab">Protéines, glucides, lipides</div>
      <button class="mute" style="text-decoration:underline;min-height:32px;font-size:13px" data-act="sec" data-arg="obj">Cibles</button></div>
    ${MAC.map(([m, label, col]) => `<div class="mrow"><span>${label}</span><div class="bar"><i style="width:${Math.min(100, g[m] ? (t[m] / g[m]) * 100 : 0)}%;background:${col}"></i></div><b>${nf(Math.round(t[m]))} <small>/ ${nf(g[m])} g</small></b></div>`).join('')}
    ${t.miss ? `<p class="note">${t.miss === t.n ? 'Aucun détail pour les aliments de cette journée.' : pl(t.miss, 'aliment', 'aliments') + ' sur ' + t.n + ' sans détail : le vrai total est plus haut.'}</p>` : ''}</section>`;
}

/* ---------- Habitudes : deux sortes ----------
   « do »    : à faire, une case par jour, avec un nombre de jours visé par semaine (perWeek, 7 = tous les jours).
   « limit » : à limiter, un compteur par jour avec un maximum (max).
   Les deux peuvent avoir une durée (weeks, 0 = sans fin) à partir de leur date de départ (start). */
const isLimit = (h) => h.kind === 'limit';
const countOf = (p, h, d) => (getDay(p, d).counts || {})[h.id] || 0;
const okDay = (p, h, d) => (isLimit(h) ? countOf(p, h, d) <= (h.max ?? 1) : !!getDay(p, d).habits[h.id]);
const weekOf = (d) => { const mon = addDays(d, -((fromIso(d).getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(mon, i)); };
const weekScore = (p, h, d) => weekOf(d).filter((x) => x <= today() && !!getDay(p, x).habits[h.id]).length;
function streak(p, h) {
  const t = today(), floor = h.start || '0000-00-00';
  if (isLimit(h) && !h.start) return 0;
  let d = t, n = 0;
  if (!okDay(p, h, d)) { if (isLimit(h)) return 0; d = addDays(d, -1); } // dépasser aujourd'hui casse la série; pas encore coché, non
  while (d >= floor && n < 3650 && okDay(p, h, d)) { n++; d = addDays(d, -1); }
  return n;
}
// Avancement d'une habitude à durée fixe : { day, total, over }
function challenge(h) {
  if (!h.weeks || !h.start) return null;
  const day = Math.round((fromIso(today()) - fromIso(h.start)) / 86400000) + 1, total = h.weeks * 7;
  return { day: Math.min(day, total), total, over: day > total };
}
const doneToday = (p, d) => p.habits.filter((h) => okDay(p, h, d)).length;

/* ---------- Morceaux d'écran ---------- */
function dateLabel(d) {
  if (d === today()) return "Aujourd'hui";
  if (d === addDays(today(), -1)) return 'Hier';
  return cap(fromIso(d).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }));
}
function head(title, sub) {
  const who = ['jo', 'lori'].map((k) => `<button data-act="who" data-arg="${k}" aria-pressed="${S.who === k}">${esc(S.profiles[k].name)}</button>`).join('');
  return `<div class="head"><div class="ttl"><small>${esc(sub)}</small><h1>${esc(title)}</h1></div>
    <div class="row" style="gap:6px"><div class="who">${who}</div><button class="icon" data-act="set" aria-label="Réglages">${svg('gear')}</button></div></div>`;
}
function dayNav() {
  return `<div class="daynav"><button class="icon" data-act="day" data-arg="-1" aria-label="Jour précédent">${svg('left')}</button>
    <span>${esc(dateLabel(ui.date))}</span>
    <button class="icon" data-act="day" data-arg="1" aria-label="Jour suivant" ${ui.date >= today() ? 'disabled' : ''}>${svg('right')}</button></div>`;
}
function habitRow(p, h, d) {
  if (isLimit(h)) {
    const n = countOf(p, h, d), max = h.max ?? 1, over = n > max;
    return `<div class="habit lim ${over ? 'over' : ''}"><span class="t">${esc(h.name)}</span>
      <span class="chip ${over ? '' : 'lime'}" style="align-self:center">${n} / ${max}</span>
      <button class="icon ghost" data-act="cnt" data-arg="${h.id}" data-d="${d}" data-n="-1" aria-label="Enlever un ${esc(h.name)}" ${n ? '' : 'disabled'}>${svg('minus', 18, 2.5)}</button>
      <button class="icon blue" data-act="cnt" data-arg="${h.id}" data-d="${d}" data-n="1" aria-label="Ajouter un ${esc(h.name)}">${svg('plus', 20, 2.5)}</button></div>`;
  }
  const on = !!getDay(p, d).habits[h.id], per = h.perWeek || 7, st = streak(p, h), sc = weekScore(p, h, d);
  const chip = per < 7 ? `<span class="chip ${sc >= per ? 'lime' : ''}" style="align-self:center">${sc} / ${per} cette sem.</span>` : st > 0 ? `<span class="chip">${st} j de suite</span>` : '';
  return `<button class="habit" data-act="hab" data-arg="${h.id}" data-d="${d}" aria-pressed="${on}">
    <span class="tick ${on ? 'on' : ''}">${svg('tick', 14, 3.5)}</span><span class="t">${esc(h.name)}</span>${chip}</button>`;
}

/* ---------- Accueil ---------- */
function viewHome() {
  const p = P(), day = getDay(p, ui.date);
  const eat = eaten(day), burn = day.watch.cal || 0, budget = p.goalCal + burnOf(p, day), left = budget - eat;
  const ratio = Math.max(0, Math.min(1, budget ? eat / budget : 0));
  const w = sortedW(p), cur = w.length ? w[w.length - 1].w : null, lo = lost(p);
  const pct = (lo !== null && p.targetW && w[0].w > p.targetW) ? Math.max(0, Math.min(100, (lo / (w[0].w - p.targetW)) * 100)) : 0;
  const done = doneToday(p, ui.date);
  const sl = day.watch.sleep;
  return head('Salut ' + p.name, cap(fromIso(today()).toLocaleDateString('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' }))) + (typeof syncBanner === 'function' ? syncBanner() : '') + dayNav() + `
  <section class="hero">
    <div class="ring"><svg width="116" height="116" viewBox="0 0 116 116" aria-hidden="true">
      <circle cx="58" cy="58" r="50" fill="none" stroke="#5565EA" stroke-width="12"/>
      <circle cx="58" cy="58" r="50" fill="none" stroke="${left < 0 ? '#FF9A66' : '#C6F24E'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Math.round(314 * ratio)} 314" transform="rotate(-90 58 58)"/></svg>
      <div><b>${nf(Math.abs(left))}</b><span>${left < 0 ? 'cal de trop' : 'cal restantes'}</span></div></div>
    <dl><div class="lab">Calories du jour</div>
      <div><dt>Mangé</dt><dd>${nf(eat)}</dd></div>
      <div><dt>Brûlé (montre)</dt><dd style="color:#C6F24E">${p.noBurn ? '' : '+ '}${nf(burn)}</dd></div>
      <div class="sum"><dt>Objectif</dt><dd>${nf(p.goalCal)}</dd></div></dl>
  </section>
  ${macroCard(p, day)}
  <div class="two">
    <section class="card water"><div class="lab">Eau</div>
      <div class="big">${vf(day.water)} / ${waterGoal(p)} <small>verres</small></div>
      <div class="mute" style="color:#10162F;font-size:12px;font-weight:600">${litres(day.water)} sur ${litres(waterGoal(p))}</div>
      <div class="drops">${Array.from({ length: Math.min(12, waterGoal(p)) }, (_, i) => `<i class="${i < day.water ? 'on' : ''}"></i>`).join('')}</div>
      ${p.gourde ? `<button class="btn dark" data-act="water" data-arg="${p.gourde / VERRE}">+ 1 gourde · ${litres(p.gourde / VERRE)}</button>` : ''}
      <div class="row" style="gap:6px"><button class="btn dark" data-act="water" data-arg="1">+ 1 verre</button>
      <button class="icon ghost" style="color:#10162F" data-act="water" data-arg="undo" aria-label="Annuler le dernier ajout d'eau" ${day.water ? '' : 'disabled'}>${svg('x', 18)}</button></div></section>
    <section class="card"><div class="lab">Poids</div>
      ${cur === null ? `<div class="mute">Pas encore de pesée</div><button class="btn dark" style="margin-top:auto" data-act="addW">+ Pesée</button>` : `
      <div class="big">${wf(cur)} <small>lb</small></div>
      ${lo !== null ? `<div class="chip lime">${signed(lo)} lb depuis le départ</div>` : ''}
      <div style="margin-top:auto;display:flex;flex-direction:column;gap:5px">
        ${p.targetW ? `<div class="bar"><i style="width:${pct}%;background:#FF6A1F"></i></div><div class="mute">Objectif ${wf(p.targetW)} lb</div>` : `<button class="mute" style="text-align:left;text-decoration:underline;min-height:44px" data-act="sec" data-arg="obj">Fixer un objectif</button>`}</div>`}
    </section>
  </div>
  <section class="card"><div class="row"><div class="row" style="gap:8px;font-weight:700;color:#2B3FE0">${svg('watch', 18)}<span style="color:#10162F">Montre Garmin</span></div>
      <button class="mute" style="text-decoration:underline;min-height:44px" data-act="watch">${day.watch.auto ? 'Reçu à ' + new Date(day.watch.auto).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }) : 'Entrer mes chiffres'}</button></div>
    <div class="three"><div><b>${day.watch.steps ? nf(day.watch.steps) : '—'}</b><span class="mute">pas</span></div>
      <div><b>${burn ? nf(burn) : '—'}</b><span class="mute">cal actives</span></div>
      <div><b>${sl ? Math.floor(sl) + ' h ' + String(Math.round((sl % 1) * 60)).padStart(2, '0') : '—'}</b><span class="mute">sommeil</span></div></div></section>
  <div class="row"><h2>Habitudes du jour</h2><span class="mute" style="font-weight:600">${done} / ${p.habits.length}</span></div>
  ${p.habits.length ? p.habits.map((h) => habitRow(p, h, ui.date)).join('') : `<button class="btn soft" data-act="addHab">+ Ajouter une première habitude</button>`}
  ${typeof duoCard === 'function' ? duoCard() : ''}
  <button class="card weekbtn" data-act="week"><span><b>Ma semaine</b><span class="mute">Tes réussites pis quoi viser ensuite</span></span>${svg('right', 18)}</button>`;
}

/* ---------- Repas ---------- */
function viewFood() {
  const p = P(), day = getDay(p, ui.date);
  const eat = eaten(day), budget = p.goalCal + burnOf(p, day), left = budget - eat, hier = getDay(p, addDays(ui.date, -1)).meals;
  return head('Repas du jour', dateLabel(ui.date)) + dayNav() + `
  <section class="card orange"><div class="row" style="align-items:baseline"><div class="big" style="font-size:30px">${nf(eat)} <small style="font-weight:600">/ ${nf(budget)} cal</small></div>
    <b style="font-size:13px">${left < 0 ? nf(-left) + ' de trop' : nf(left) + ' restantes'}</b></div>
    <div class="bar"><i style="width:${Math.min(100, budget ? (eat / budget) * 100 : 0)}%"></i></div></section>
  ${macroCard(p, day)}
  ${MEALS.map(([k, label]) => {
    const items = day.meals[k], tot = items.reduce((a, it) => a + it.cal, 0);
    return `<section class="card" style="gap:6px"><div class="row"><h2 style="font-size:16px">${label}</h2>
      <div class="row"><span class="mute" style="font-weight:700">${nf(tot)} cal</span>
      <button class="icon ${items.length ? 'soft' : 'blue'}" data-act="addFood" data-arg="${k}" aria-label="Ajouter à ${label}">${svg('plus', 20, 2.5)}</button></div></div>
      ${items.length ? items.map((it, i) => `<div class="item"><span>${esc(it.name)}${MAC.some(([m]) => typeof it[m] === 'number') ? `<small class="mac">P ${nf(Math.round(it.pr || 0))} · G ${nf(Math.round(it.gl || 0))} · L ${nf(Math.round(it.li || 0))} g</small>` : ''}</span><b>${nf(it.cal)}</b>
        <button class="icon ghost" data-act="delFood" data-arg="${k}" data-i="${i}" aria-label="Enlever ${esc(it.name)}">${svg('x', 16)}</button></div>`).join('') : `<div class="mute">Rien d'entré encore</div>`}
      ${!items.length && hier[k].length ? `<button class="btn soft" data-act="likeYesterday" data-arg="${k}">Comme ${ui.date === today() ? 'hier' : 'la veille'} · ${nf(hier[k].reduce((a, it) => a + it.cal, 0))} cal</button>` : ''}
      ${items.length >= 2 ? `<button class="linkbtn" data-act="saveCombo" data-arg="${k}">Sauvegarder ce repas</button>` : ''}
    </section>`;
  }).join('')}`;
}

/* ---------- Habitudes ---------- */
function viewHabits() {
  const p = P(), t = today(), days = weekOf(t), dow = days.indexOf(t);
  const best = p.habits.map((h) => ({ h, n: streak(p, h) })).sort((a, b) => b.n - a.n)[0];
  const names = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const card = (h) => {
    const lim = isLimit(h), max = h.max ?? 1, per = h.perWeek || 7, ch = challenge(h), st = streak(p, h);
    const sc = lim ? days.filter((x) => x <= t && (!h.start || x >= h.start) && okDay(p, h, x)).length : weekScore(p, h, t);
    const goal = (lim ? 'Maximum ' + max + ' par jour' : per === 7 ? 'Tous les jours' : per + (per > 1 ? ' jours' : ' jour') + ' par semaine') + (h.steps ? ' · palier ' + ((h.step || 0) + 1) + ' de ' + h.steps.length : '');
    const chip = lim ? `<span class="chip ${countOf(p, h, t) > max ? '' : 'lime'}">${st} j sans dépasser</span>`
      : `<span class="chip ${sc >= per ? 'lime' : ''}">${sc} / ${per === 7 ? dow + 1 : per} cette semaine</span>`;
    return `<section class="card"><div class="row"><h2 style="font-family:inherit;font-size:16px;font-weight:600;min-width:0">${esc(h.name)}</h2>
      <div class="row" style="gap:0"><button class="icon ghost" data-act="editHab" data-arg="${h.id}" aria-label="Modifier ${esc(h.name)}">${svg('pencil', 18)}</button>
      <button class="icon ghost" data-act="delHab" data-arg="${h.id}" aria-label="Supprimer ${esc(h.name)}">${svg('x', 16)}</button></div></div>
      <div class="row" style="justify-content:flex-start;flex-wrap:wrap;gap:6px"><span class="mute">${goal}</span>${chip}</div>
      ${h.replaces ? `<div class="swap"><s>${esc(h.replaces)}</s><span style="color:#C6F24E;display:flex">${svg('arrow', 18, 2.5)}</span><b>${esc(h.name)}</b></div>` : ''}
      <div class="week">${days.map((x, i) => {
        const fut = x > t, before = h.start && x < h.start, lab = esc(dateLabel(x));
        if (lim) {
          const n = countOf(p, h, x);
          return `<button data-act="setCnt" data-arg="${h.id}" data-d="${x}" ${fut ? 'disabled' : ''} aria-label="${lab} : ${n}"><i class="num ${fut ? 'fut' : before && !n ? 'na' : n > max ? 'bad' : 'on'}">${fut || (before && !n) ? '' : n}</i>${names[i]}</button>`;
        }
        const on = !!getDay(p, x).habits[h.id];
        return `<button data-act="hab" data-arg="${h.id}" data-d="${x}" ${fut ? 'disabled' : ''} aria-pressed="${on}" aria-label="${lab}"><i class="${fut ? 'fut' : on ? 'on' : before || per < 7 ? 'na' : ''}"></i>${names[i]}</button>`;
      }).join('')}</div>
      ${lim ? `<div class="row"><span style="font-weight:600">Aujourd'hui : ${countOf(p, h, t)} / ${max}</span><div class="row" style="gap:6px">
        <button class="icon soft" data-act="cnt" data-arg="${h.id}" data-d="${t}" data-n="-1" aria-label="Enlever un" ${countOf(p, h, t) ? '' : 'disabled'}>${svg('minus', 18, 2.5)}</button>
        <button class="btn dark" style="width:auto;padding:0 18px" data-act="cnt" data-arg="${h.id}" data-d="${t}" data-n="1">+ 1</button></div></div>` : ''}
      ${ch ? (ch.over && h.steps && typeof stepEndCard === 'function' ? stepEndCard(p, h) : ch.over ? `<div class="done"><b>Défi de ${h.weeks} ${h.weeks > 1 ? 'semaines' : 'semaine'} terminé</b><span class="mute">Tu veux faire quoi avec cette habitude-là?</span>
        <div class="acts"><button class="btn soft" data-act="keepHab" data-arg="${h.id}">La garder</button><button class="btn" data-act="editHab" data-arg="${h.id}">Modifier</button></div></div>`
        : `<div><div class="row mute" style="margin-bottom:4px"><span>Jour ${ch.day} de ${ch.total}</span><span>${ch.total - ch.day ? 'Reste ' + (ch.total - ch.day) + ' j' : 'Dernier jour'}</span></div>
        <div class="bar"><i style="width:${(ch.day / ch.total) * 100}%"></i></div></div>`) : ''}</section>`;
  };
  return head('Mes habitudes', 'Semaine du ' + fromIso(days[0]).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })) + `
  ${best ? `<section class="card limecard"><div class="n">${best.n}</div><div style="flex:1"><div style="font-size:17px;font-weight:700">${best.n > 1 ? 'jours de suite' : 'jour de suite'}</div>
    <div style="font-size:13px;margin-top:2px">${best.n ? 'Ta meilleure série : ' + esc(best.h.name) + '.' : 'Coche une habitude aujourd\'hui pour partir ta série.'}</div></div>${svg('flame', 40)}</section>` : `<div class="card empty">Aucune habitude encore. Commence par une seule, facile à tenir.</div>`}
  ${p.habits.map(card).join('')}
  <button class="btn" data-act="addHab">+ Nouvelle habitude</button>
  <button class="btn soft" data-act="sec" data-arg="plan">Voir des suggestions d'habitudes</button>`;
}

/* ---------- Poids ---------- */
function viewWeight() {
  const p = P(), w = sortedW(p);
  let body;
  if (!w.length) {
    body = `<div class="card empty">Entre ta première pesée pour partir le suivi.</div>`;
  } else {
    const start = w[0].w, cur = w[w.length - 1].w, lo = start - cur, tg = p.targetW;
    const total = tg && start > tg ? start - tg : null;
    const all = w.map((x) => x.w).concat(tg ? [tg] : []);
    const hi = Math.max(...all) + 0.5, low = Math.min(...all) - 0.5;
    const y = (v) => 10 + ((hi - v) / (hi - low)) * 110;
    const t0 = fromIso(w[0].d).getTime(), t1 = fromIso(w[w.length - 1].d).getTime();
    const x = (d) => (t1 === t0 ? 163 : 8 + ((fromIso(d).getTime() - t0) / (t1 - t0)) * 308);
    const pts = w.map((k) => `${x(k.d).toFixed(1)} ${y(k.w).toFixed(1)}`);
    const steps = total ? [5, 10, 15, 20, 25, 30, 40, 50, 75, 100].filter((s) => s < total) : [5, 10, 15];
    const first = Math.max(0, Math.min(steps.length - 3, steps.findIndex((s) => lo < s) - 1));
    const shown = steps.slice(first, first + 3);
    const other = S.profiles[S.who === 'jo' ? 'lori' : 'jo'], lo2 = lost(other);
    const sd = (d) => fromIso(d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
    body = `<section class="card" style="border-radius:24px"><div class="row" style="align-items:baseline"><div class="big" style="font-size:32px">${wf(cur)} <small>lb</small></div>
        ${w.length > 1 ? `<span class="chip lime">${signed(lo)} lb</span>` : ''}</div>
      <svg width="100%" viewBox="0 0 326 130" role="img" aria-label="Courbe du poids, de ${wf(start)} à ${wf(cur)} livres">
        <path d="M0 20H326M0 60H326M0 100H326" stroke="#E4E8F2"/>
        ${tg ? `<path d="M0 ${y(tg).toFixed(1)}H326" stroke="#FF6A1F" stroke-width="2" stroke-dasharray="6 6"/>` : ''}
        ${w.length > 1 ? `<path d="M${pts.join('L')}" fill="none" stroke="#2B3FE0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        <circle cx="${x(w[w.length - 1].d).toFixed(1)}" cy="${y(cur).toFixed(1)}" r="7" fill="#2B3FE0" stroke="#fff" stroke-width="3"/></svg>
      <div class="row mute" style="font-size:12px"><span>${sd(w[0].d)}</span><span>${sd(w[w.length - 1].d)}</span></div></section>
    <div class="three" style="gap:12px"><div class="stat"><span>Départ</span><b>${wf(start)}</b></div><div class="stat blue"><span>Actuel</span><b>${wf(cur)}</b></div>
      <div class="stat orange"><span>Objectif</span><b>${tg ? wf(tg) : '—'}</b></div></div>
    ${total ? `<section class="card"><div class="row" style="font-size:14px"><b>${cur <= tg ? 'Objectif atteint' : Math.round(Math.max(0, lo / total) * 100) + ' % du chemin fait'}</b><span class="mute">${cur <= tg ? '' : 'Reste ' + wf(cur - tg) + ' lb'}</span></div>
      <div class="bar" style="height:12px"><i style="width:${Math.max(0, Math.min(100, (lo / total) * 100))}%"></i></div></section>` : `<button class="btn soft" data-act="sec" data-arg="obj">Fixer mon poids visé</button>`}
    <h2 style="font-size:15px">Paliers</h2>
    <div class="badges">${shown.map((s) => `<div class="badge ${lo >= s ? 'on' : ''}"><b>−${s} lb</b><span>${lo >= s ? 'Atteint' : 'À venir'}</span></div>`).join('')}
      ${tg ? `<div class="badge ${cur <= tg ? 'on' : ''}"><b>${wf(tg)}</b><span>Objectif</span></div>` : ''}</div>
    ${lo2 !== null && w.length > 1 ? `<section class="card darkcard"><span>Vous deux ensemble</span><b>${signed(lo + lo2)} lb</b></section>` : ''}
    <h2 style="font-size:15px">Dernières pesées</h2>
    <section class="card" style="gap:6px">${[...w].reverse().slice(0, 6).map((k, i) => `<div class="item" ${i ? '' : 'style="border-top:0;padding-top:0"'}><span>${esc(dateLabel(k.d))}</span><b>${wf(k.w)} lb</b>
      <button class="icon ghost" data-act="delW" data-arg="${k.d}" aria-label="Supprimer la pesée du ${esc(dateLabel(k.d))}">${svg('x', 16)}</button></div>`).join('')}</section>`;
  }
  return head('Mon poids', w.length ? 'Depuis le ' + fromIso(w[0].d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }) : 'Suivi du poids') + body + `<button class="btn" data-act="addW">+ Ajouter une pesée</button>` + measuresCard(p);
}

/* ---------- Mensurations (onglet Poids) ---------- */
const MEASURES = [['taille', 'Taille'], ['hanches', 'Hanches'], ['poitrine', 'Poitrine'], ['cuisse', 'Cuisse']];
function measuresCard(p) {
  const ms = (p.measures || []).slice().sort((a, b) => a.d.localeCompare(b.d)), po = (v) => String(v).replace('.', ',');
  const rows = MEASURES.map(([k, label]) => {
    const vals = ms.filter((m) => m[k] != null); if (!vals.length) return '';
    const first = vals[0][k], last = vals[vals.length - 1][k], diff = Math.round((first - last) * 10) / 10;
    return `<div class="item"><span>${label}</span><b>${po(last)} po</b>${vals.length > 1 ? `<span class="chip ${diff > 0 ? 'lime' : ''}" style="align-self:center;min-width:64px;text-align:center">${diff > 0 ? '−' + po(diff) : diff < 0 ? '+' + po(-diff) : '='} po</span>` : ''}</div>`;
  }).join('');
  return `<h2 style="font-size:15px">Mensurations</h2><section class="card" style="gap:6px">
    ${rows ? rows.replace('class="item"', 'class="item" style="border-top:0;padding-top:0"') : `<div class="empty">Quand la balance bouge plus, c'est souvent le tour de taille qui continue de descendre.</div>`}
    ${ms.length ? `<div class="row mute" style="border-top:1px solid var(--line);padding-top:8px"><span>Dernière mesure : ${esc(dateLabel(ms[ms.length - 1].d).toLowerCase())}${ms.length > 1 ? ' · depuis le ' + fromIso(ms[0].d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }) : ''}</span>
      <button class="icon ghost" style="width:36px;height:36px" data-act="delM" data-arg="${ms[ms.length - 1].d}" aria-label="Supprimer la dernière mesure">${svg('x', 16)}</button></div>` : ''}
    <button class="btn soft" data-act="addM">+ Ajouter des mesures</button></section>`;
}

/* ---------- Réglages ---------- */
function viewSet() {
  const p = P(), r = remOf(p), other = S.who === 'jo' ? 'lori' : 'jo';
  const back = (label) => `<button class="btn soft" style="width:auto;display:flex;align-items:center;gap:4px;padding:0 14px 0 8px" data-act="${ui.sec ? 'sec' : 'back'}" data-arg="">${svg('left', 18)}${label}</button>`;
  const pu = typeof PU === 'undefined' ? null : PU, sy = typeof SY === 'undefined' ? null : SY;
  const notifOn = !!(pu && pu.sub && pu.cle === S.who);
  if (!ui.sec) {
    const every = { 30: 'aux 30 min', 45: 'aux 45 min', 60: 'à chaque heure', 90: 'aux 90 min', 120: 'aux 2 heures' }[r.waterEvery] || '';
    const nHab = p.habits.filter((h) => h.remOn).length + (r.habits ? 1 : 0);
    const rows = [
      ['plan', 'flame', '#C6F24E', '#10162F', 'Mon bilan et mon plan', p.bilan ? 'Repères personnels pis suggestions d\'habitudes' : 'À faire : 2 minutes de questions'],
      ['profil', 'user', '#2B3FE0', '#fff', 'Profil', p.name],
      ['obj', 'target', '#FF6A1F', '#10162F', 'Objectifs et pesée', nf(p.goalCal) + ' cal par jour' + (p.targetW ? ' · visé ' + wf(p.targetW) + ' lb' : '')],
      ['eau', 'drop', '#19C2D6', '#10162F', 'Eau', waterGoal(p) + ' verres par jour' + (r.water ? ' · rappel ' + every : '')],
      ['alim', 'food', '#FFE3D3', '#8A2E00', 'Alimentation', (r.meals ? 'Rappels de repas actifs' : 'Rappels de repas éteints') + ' · ' + p.favs.length + (p.favs.length > 1 ? ' favoris' : ' favori')],
      ['gouts', 'star', '#C6F24E', '#10162F', 'Goûts et allergies', goutsSub(p)],
      ['hab', 'check', '#E4E8F2', '#10162F', 'Habitudes', nHab ? nHab + (nHab > 1 ? ' rappels actifs' : ' rappel actif') : 'Aucun rappel actif'],
      ['montre', 'watch', '#19C2D6', '#10162F', 'Montre Garmin', typeof montreSub === 'function' ? montreSub(p) : 'Pas disponible'],
      ['notif', 'bell', '#10162F', '#fff', 'Notifications sur ce cell', !pu || !pu.ok ? 'Pas disponibles ici' : notifOn ? 'Activées pour ' + p.name : pu.sub ? 'Activées pour ' + S.profiles[pu.cle].name : 'Pas activées'],
      ['sync', 'sync', '#2B3FE0', '#fff', 'Synchronisation', !sy || !sy.ready ? 'Pas configurée' : sy.user ? 'Connecté' : 'Pas connecté sur ce cell'],
      ['save', 'save', '#E4E8F2', '#10162F', 'Sauvegarde', 'Exporter ou importer une copie']
    ];
    return `<div class="head"><div class="ttl"><small>Profil de ${esc(p.name)}</small><h1>Réglages</h1></div>${back('Retour')}</div>
    <section class="card menu">${rows.map(([k, ic, bg, fg, title, sub]) => `<button data-act="sec" data-arg="${k}">
      <span class="tile" style="background:${bg};color:${fg}">${svg(ic, 22)}</span>
      <span class="txt"><b>${title}</b><span class="mute">${esc(sub)}</span></span>${svg('right', 18)}</button>`).join('')}</section>`;
  }
  const page = (title, body) => `<div class="head"><div class="ttl"><small>Réglages · ${esc(p.name)}</small><h1>${title}</h1></div>${back('Réglages')}</div>${body}`;
  // Sélecteur d'heure maison (24 h, aux 5 minutes) : le sélecteur natif d'Android s'affichait mal.
  const time = (key, val, label, attr = 'rem') => {
    const [h, m] = /^\d\d:\d\d$/.test(val || '') ? val.split(':') : ['12', '00'];
    const ms = [...new Set(['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', m])].sort();
    const opt = (v, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${v}</option>`;
    return `<div class="field"><span>${label}</span><span class="tsel" data-${attr}="${key}">
      <select data-part="h" aria-label="${label} : heure">${Array.from({ length: 24 }, (_, i) => opt(String(i).padStart(2, '0'), h)).join('')}</select><b>h</b>
      <select data-part="m" aria-label="${label} : minutes">${ms.map((v) => opt(v, m)).join('')}</select></span></div>`;
  };
  const sw = (key, on, label, attr = 'rem') => `<label class="check switch"><span>${label}</span><input type="checkbox" data-${attr}="${key}" ${on ? 'checked' : ''}></label>`;
  const sel = (key, val, label, opts) => `<label>${label}<select data-rem="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const hint = notifOn ? '' : `<button class="card hintcard" data-act="sec" data-arg="notif"><span>Les notifications de ${esc(p.name)} sont pas activées sur ce cell : les rappels arriveront pas ici.</span><b>Activer</b></button>`;

  if (ui.sec === 'semaine') return typeof weekPage === 'function' ? weekPage() : '';
  if (ui.sec === 'plan') return page('Mon plan', typeof planPage === 'function' ? planPage() : `<div class="card empty">Le bilan est pas disponible.</div>`);

  if (ui.sec === 'profil') return page('Profil', `<section class="card"><label>Nom affiché<input type="text" id="s-name" value="${esc(p.name)}" maxlength="14"></label>
    <p class="note">C'est le nom qui apparaît sur le bouton en haut de l'app pis dans « Salut ».</p>
    <button class="btn" data-act="saveSet">Enregistrer</button></section>
    <section class="card"><h2>L'autre profil</h2><p class="mute">Pour régler le profil de ${esc(S.profiles[other].name)}, change de profil ici.</p>
    <button class="btn soft" data-act="who" data-arg="${other}">Passer à ${esc(S.profiles[other].name)}</button></section>`);

  if (ui.sec === 'obj') return page('Objectifs', `<section class="card"><label>Objectif de calories par jour<input type="text" inputmode="numeric" id="s-cal" value="${p.goalCal}"></label>
    <label>Poids visé (lb)<input type="text" inputmode="decimal" id="s-tw" value="${p.targetW ? wf(p.targetW) : ''}" placeholder="ex. 195"></label>
    <button class="btn" data-act="saveSet">Enregistrer</button></section>
    <section class="card"><h2>Protéines, glucides, lipides</h2>
      <p class="mute">${p.macros ? 'Tes cibles à toi' : 'Cibles calculées par l\'app'} : <b>${nf(macroGoals(p).pr)} g</b> de protéines, <b>${nf(macroGoals(p).gl)} g</b> de glucides, <b>${nf(macroGoals(p).li)} g</b> de lipides par jour.</p>
      <div class="acts"><button class="btn soft" data-act="macEdit">Modifier</button>${p.macros ? `<button class="btn soft" data-act="macAuto">Calcul automatique</button>` : ''}</div>
      <p class="note">Le calcul part de ton poids pis de ton objectif de calories : environ 1,4 g de protéines par kilo, 30 % des calories en lipides, le reste en glucides. Il se réajuste quand ton poids ou ton objectif change. Ce sont des repères généraux, pas un avis médical : une nutritionniste peut te donner des cibles à ta mesure.</p></section>
    <section class="card"><h2>Calcul calorique</h2><p class="mute">Estime tes calories par jour selon ton âge, ta taille, ton poids pis ton niveau d'activité.</p>
    <button class="btn soft" data-act="calc">Calculer mon objectif</button></section>
    <section class="card"><h2>Pesée de la semaine</h2>${sw('weigh', r.weigh, 'Me rappeler de me peser')}
    ${r.weigh ? `<div class="acts">${sel('weighD', r.weighD, 'Jour', ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'].map((d, i) => [i, d]))}${time('weighT', r.weighT, 'Heure')}</div>
    <p class="note">Pas de rappel si t'as déjà entré ta pesée ce jour-là.</p>` : ''}</section>${r.weigh ? hint : ''}`);

  if (ui.sec === 'eau') return page('Eau', `<section class="card"><h2>Objectif</h2>
    <label>Verres par jour<select data-p="waterGoal">${[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `<option value="${n}" ${n === waterGoal(p) ? 'selected' : ''}>${n} verres · ${litres(n)}</option>`).join('')}</select></label>
    <p class="note">1 verre = 250 ml. Une bouteille de 500 ml compte pour 2 verres.</p></section>
    <section class="card"><h2>Ma gourde</h2><p class="mute">Si tu bois à la gourde, entre sa grosseur : un bouton « + 1 gourde » s'ajoute sur l'accueil, pour la noter d'un coup quand elle est finie.</p>
    <label>Grosseur de ma gourde (ml)<input type="text" inputmode="numeric" data-p="gourde" value="${p.gourde || ''}" placeholder="ex. 1100"></label>
    ${p.gourde ? `<p class="note">Une gourde de ${nf(p.gourde)} ml compte pour ${vf(p.gourde / VERRE)} verres. Ton objectif de ${waterGoal(p)} verres, c'est ${vf((waterGoal(p) * VERRE) / p.gourde)} gourdes.</p>` : `<p class="note">Laisse vide si t'en as pas.</p>`}</section>
    <section class="card"><h2>Rappel pour boire</h2>${sw('water', r.water, 'Me rappeler de boire')}
    ${r.water ? `${sel('waterEvery', r.waterEvery, 'Fréquence', [[30, 'Aux 30 minutes'], [45, 'Aux 45 minutes'], [60, 'À chaque heure'], [90, 'Aux 90 minutes'], [120, 'Aux 2 heures']])}
    <div class="acts">${time('waterFrom', r.waterFrom, 'À partir de')}${time('waterTo', r.waterTo, 'Jusqu\'à')}</div>
    <p class="note">Ça arrête tout seul pour la journée quand t'as atteint ton objectif. La notification a un bouton « + 1 verre » pour le noter d'un coup.</p>` : ''}</section>
    <section class="card"><h2>Rappel pour noter</h2>
    ${sel('waterLog', r.waterLog, 'Me rappeler de noter mes verres', [['off', 'Jamais'], ['end', 'Une fois, en fin de journée'], ['times', 'À des heures fixes']])}
    ${r.waterLog === 'end' ? time('waterLogEnd', r.waterLogEnd, 'Heure') : ''}
    ${r.waterLog === 'times' ? `<div class="three">${r.waterLogT.map((t, i) => time('waterLogT.' + i, t, 'Heure ' + (i + 1))).join('')}</div>` : ''}
    ${r.waterLog !== 'off' ? `<p class="note">Pas de rappel si ton objectif est déjà atteint.</p>` : ''}</section>${r.water || r.waterLog !== 'off' ? hint : ''}`);

  if (ui.sec === 'alim') return page('Alimentation', `<section class="card"><h2>Rappels de repas</h2>${sw('meals', r.meals, 'Me rappeler d\'entrer mes repas')}
    ${r.meals ? `<div class="three">${time('mealT.dej', r.mealT.dej, 'Déjeuner')}${time('mealT.din', r.mealT.din, 'Dîner')}${time('mealT.sou', r.mealT.sou, 'Souper')}</div>
    <p class="note">Chaque rappel part seulement s'il y a rien d'entré pour ce repas-là.</p>` : ''}</section>${r.meals ? hint : ''}
    <section class="card"><h2>Repas sauvegardés</h2><p class="mute">Des repas complets à ajouter en un clic. Pour en créer un, entre un repas d'au moins deux aliments, puis tape « Sauvegarder ce repas ».</p>
    ${(p.combos || []).length ? p.combos.map((c, i) => `<div class="item" ${i ? '' : 'style="border-top:0;padding-top:0"'}><span>${esc(c.name)}<small class="mute" style="display:block">${c.items.map((x) => esc(x.name)).join(', ')}</small></span><b style="white-space:nowrap">${nf(c.items.reduce((a, x) => a + x.cal, 0))} cal</b>
      <button class="icon ghost" data-act="delCombo" data-arg="${i}" aria-label="Supprimer ${esc(c.name)}">${svg('x', 16)}</button></div>`).join('') : `<div class="empty">Aucun repas sauvegardé encore.</div>`}</section>
    <section class="card"><h2>Aliments favoris</h2><p class="mute">Tes aliments de tous les jours, pour les ajouter à un repas en un clic.</p>
    ${p.favs.length ? p.favs.map((f, i) => `<div class="item" ${i ? '' : 'style="border-top:0;padding-top:0"'}><span>${esc(f.name)}</span><b>${nf(f.cal)} cal</b>
      <button class="icon ghost" data-act="delFav" data-arg="${i}" aria-label="Enlever ${esc(f.name)} des favoris">${svg('x', 16)}</button></div>`).join('') : `<div class="empty">Aucun favori encore.</div>`}
    <button class="btn" data-act="addFav">+ Ajouter un favori</button></section>`);

  if (ui.sec === 'gouts') {
    const g = p.gouts || {}, box = (k, label, ph) => `<label class="field">${label}<textarea data-g="${k}" rows="2" maxlength="300" placeholder="${ph}">${esc(g[k] || '')}</textarea></label>`;
    return page('Goûts et allergies', `<section class="card"><h2>Allergies et intolérances</h2>
      <p class="mute">Le coach proposera jamais ces aliments-là. Sépare-les par des virgules.</p>
      ${box('allergies', 'À éviter absolument', 'Ex. : arachides, fruits de mer, lactose')}
      <p class="note">Le coach est une IA : il peut se tromper sur ce qu'un plat contient. Pour une allergie, vérifie toujours les étiquettes pis les ingrédients toi-même.</p></section>
    <section class="card"><h2>Mes goûts</h2><p class="mute">Pour que les idées de repas te ressemblent.</p>
      ${box('aimePas', 'J\'aime pas', 'Ex. : champignons, poisson, coriandre')}
      ${box('aime', 'J\'aime', 'Ex. : poulet, pâtes, mets mexicains')}
      ${box('regime', 'Ma façon de manger (au besoin)', 'Ex. : végétarien, sans porc, peu de sucre')}
      <button class="btn" data-act="goutsOk">Enregistrer</button></section>`);
  }

  if (ui.sec === 'hab') return page('Habitudes', `<section class="card"><h2>Rappel du soir</h2>${sw('habits', r.habits, 'Me rappeler s\'il en reste à cocher')}
    ${r.habits ? time('habitsT', r.habitsT, 'Heure') : ''}</section>
    <section class="card"><h2>Rappel par habitude</h2><p class="mute">Une notification à l'heure où tu veux la faire. Pas de rappel si elle est déjà cochée.</p>
    ${p.habits.filter((h) => !isLimit(h)).length ? p.habits.filter((h) => !isLimit(h)).map((h) => `<div class="habrem">${sw(h.id + '.remOn', h.remOn, esc(h.name), 'hab')}${h.remOn ? time(h.id + '.remAt', h.remAt || '18:00', 'Heure', 'hab') : ''}</div>`).join('') : `<div class="empty">Aucune habitude à faire encore.</div>`}
    <button class="btn soft" data-act="addHab">+ Nouvelle habitude</button></section>${r.habits || p.habits.some((h) => h.remOn) ? hint : ''}`);

  if (ui.sec === 'notif') return page('Notifications', (typeof pushCard === 'function' ? pushCard() : `<div class="card empty">Les notifications sont pas disponibles.</div>`) +
    `<section class="card"><h2>Où régler les rappels</h2><p class="mute">Chaque rappel se règle dans sa section : Eau, Alimentation, Habitudes, pis Objectifs pour la pesée. Ici, tu décides seulement si ce cell-ci les reçoit.</p></section>`);
  if (ui.sec === 'montre') return page('Montre Garmin', typeof montrePage === 'function' ? montrePage() : '');
  if (ui.sec === 'sync') return page('Synchro', typeof syncCard === 'function' ? syncCard() : `<div class="card empty">La synchro est pas disponible.</div>`);
  return page('Sauvegarde', `<section class="card"><p class="mute">Une copie de secours de toutes les données des deux profils, dans un fichier. Utile avant de changer de cell.</p>
    <div class="acts"><button class="btn soft" data-act="export">Exporter</button><button class="btn soft" data-act="import">Importer</button></div>
    <input type="file" id="s-file" accept="application/json,.json" hidden></section>`);
}

/* ---------- Fenêtre de saisie ---------- */
function ask(title, fields, onOk, opts = {}) {
  const dlg = $('#dlg');
  const field = (f) => {
    if (f.type === 'check') return `<label class="check"><input type="checkbox" name="${f.key}" ${f.value ? 'checked' : ''}>${esc(f.label)}</label>`;
    if (f.type === 'select') return `<label>${esc(f.label)}<select name="${f.key}">${f.options.map(([v, l]) => `<option value="${v}" ${String(v) === String(f.value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    return `<label>${esc(f.label)}<input type="${f.type === 'date' ? 'date' : 'text'}" ${f.type === 'num' ? 'inputmode="decimal"' : ''} name="${f.key}" value="${esc(f.value ?? '')}" placeholder="${esc(f.ph || '')}" ${f.max ? `max="${f.max}"` : ''} autocomplete="off"></label>`;
  };
  dlg.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${opts.top || ''}${fields.map(field).join('')}${opts.note ? `<p class="note">${opts.note}</p>` : ''}
    <div class="acts"><button type="button" class="btn soft" data-close>Annuler</button><button class="btn ${opts.danger ? 'danger' : ''}">${esc(opts.ok || 'Enregistrer')}</button></div></form>`;
  const form = dlg.querySelector('form');
  const done = () => { dlg.close(); save(); render(); };
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form), v = {};
    fields.forEach((f) => { v[f.key] = f.type === 'check' ? fd.has(f.key) : String(fd.get(f.key) || '').trim(); });
    if (onOk(v) !== false) done();
  };
  dlg.querySelector('[data-close]').onclick = () => dlg.close();
  dlg.querySelectorAll('[data-fav]').forEach((b) => { b.onclick = () => { opts.onFav(+b.dataset.fav); done(); }; });
  if (!dlg.open) dlg.showModal();
}

/* ---------- Habitude : création pis modification ---------- */
function habitDialog(h) {
  const dlg = $('#dlg');
  const WEEKS = [[0, 'Sans durée fixe'], [1, '1 semaine'], [2, '2 semaines'], [3, '3 semaines'], [4, '4 semaines'], [6, '6 semaines'], [8, '8 semaines'], [12, '12 semaines']];
  const fields = (kind) => {
    const f = [{ key: 'name', label: kind === 'limit' ? 'Ce que je veux limiter' : 'Ce que je veux faire', ph: kind === 'limit' ? 'ex. Pepsi' : 'ex. Marche de 30 min', value: h ? h.name : '' }];
    if (kind === 'limit') f.push({ key: 'max', label: 'Maximum par jour', type: 'select', value: h ? (h.max ?? 1) : 1, options: [0, 1, 2, 3, 4, 5, 6, 8, 10].map((n) => [n, n === 0 ? 'Aucun (0)' : String(n)]) });
    else {
      f.push({ key: 'per', label: 'Combien de jours par semaine', type: 'select', value: h ? (h.perWeek || 7) : 7, options: [[7, 'Tous les jours'], [6, '6 jours'], [5, '5 jours'], [4, '4 jours'], [3, '3 jours'], [2, '2 jours'], [1, '1 jour']] });
      f.push({ key: 'rep', label: 'À la place de (optionnel)', ph: 'ex. Liqueur au souper', value: h ? (h.replaces || '') : '' });
    }
    f.push({ key: 'weeks', label: 'Pendant combien de temps', type: 'select', value: h ? (h.weeks || 0) : 0, options: WEEKS });
    if (h && h.weeks) f.push({ key: 'restart', label: 'Repartir la durée à aujourd\'hui', type: 'check', value: !!(challenge(h) && challenge(h).over) });
    return f;
  };
  const step2 = (kind) => ask(h ? 'Modifier l\'habitude' : kind === 'limit' ? 'Habitude à limiter' : 'Habitude à faire', fields(kind), (v) => {
    if (!v.name) return false;
    const t = h || { id: uid(), kind, start: today() }, hadWeeks = !!(h && h.weeks);
    t.name = v.name; t.weeks = +v.weeks || 0;
    const avant = kind === 'limit' ? t.max : t.perWeek;
    if (kind === 'limit') t.max = +v.max; else { t.perWeek = +v.per || 7; t.replaces = v.rep || ''; }
    if (h && h.steps && avant !== (kind === 'limit' ? t.max : t.perWeek)) { delete t.steps; delete t.step; delete t.stepWeeks; } // objectif changé à la main
    if (!t.start || v.restart || (t.weeks && !hadWeeks)) t.start = today();
    if (!h) P().habits.push(t);
  }, { ok: h ? 'Enregistrer' : 'Ajouter', note: kind === 'limit' ? 'Tu tapes « + 1 » chaque fois que t\'en prends un. La journée est réussie si tu dépasses pas ton maximum.' : 'La semaine est réussie quand t\'atteins ton nombre de jours.' });
  if (h) { step2(isLimit(h) ? 'limit' : 'do'); return; }
  dlg.innerHTML = `<form method="dialog"><h2>Nouvelle habitude</h2><p class="mute">C'est quel genre?</p>
    <button type="button" class="kind" data-k="do"><b>À faire</b><span>Une case à cocher. Ex. marcher 30 min, manger des légumes au souper.</span></button>
    <button type="button" class="kind" data-k="limit"><b>À limiter</b><span>Un compteur avec un maximum par jour. Ex. pas plus qu'un Pepsi.</span></button>
    <button type="button" class="btn soft" data-close>Annuler</button></form>`;
  dlg.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => step2(b.dataset.k); });
  dlg.querySelector('[data-close]').onclick = () => dlg.close();
  if (!dlg.open) dlg.showModal();
}

/* Goûts et allergies : quatre petits textes par personne, lus par le coach. */
const G_KEYS = ['allergies', 'aimePas', 'aime', 'regime'];
const cleanG = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 300);
function goutsSub(p) {
  const g = p.gouts || {}, n = G_KEYS.filter((k) => k !== 'allergies' && g[k]).length;
  if (g.allergies) return 'À éviter : ' + g.allergies;
  return n ? 'Goûts notés, aucune allergie' : 'Rien de noté encore';
}

/* ---------- Actions ---------- */
const ACT = {
  who: (a) => { S.who = a.arg; },
  tab: (a) => { ui.tab = a.arg; ui.set = false; ui.sec = null; window.scrollTo(0, 0); },
  set: () => { ui.set = true; ui.sec = null; window.scrollTo(0, 0); },
  sec: (a) => { ui.set = true; ui.sec = a.arg || null; window.scrollTo(0, 0); if (a.arg === 'montre' && typeof moLoadCodes === 'function') moLoadCodes(); },
  back: () => { ui.set = false; ui.sec = null; },
  macEdit: () => {
    const p = P(), g = macroGoals(p);
    ask('Mes cibles par jour', MAC.map(([m, label]) => ({ key: m, label: label + ' (g)', type: 'num', value: g[m] })), (v) => {
      const x = {}; MAC.forEach(([m]) => { x[m] = Math.max(0, Math.min(1000, Math.round(num(v[m]) || 0))); });
      if (x.pr > 0) p.macros = x;
    }, { note: 'Pour 4 calories par gramme de protéines ou de glucides, pis 9 par gramme de lipides.' });
    return false;
  },
  macAuto: () => { delete P().macros; },
  goutsOk: () => {
    const g = {}; G_KEYS.forEach((k) => { const el = document.querySelector('[data-g=' + k + ']'); if (el) g[k] = cleanG(el.value); });
    P().gouts = g; ui.sec = null; window.scrollTo(0, 0);
  },
  day: (a) => { const d = addDays(ui.date, +a.arg); if (d <= today()) ui.date = d; },
  water: (a) => {
    const d = ensureDay(P(), ui.date), undo = a.arg === 'undo', n = undo ? -(d.wl || 1) : +a.arg;
    d.water = Math.round(Math.max(0, Math.min(40, d.water + n)) * 10) / 10;
    if (undo) delete d.wl; else d.wl = n; // le X annule le dernier ajout (un verre ou une gourde)
  },
  hab: (a) => { const d = ensureDay(P(), a.d); if (d.habits[a.arg]) delete d.habits[a.arg]; else d.habits[a.arg] = true; },
  watch: () => {
    const w = getDay(P(), ui.date).watch;
    ask('Chiffres de la montre', [
      { key: 'steps', label: 'Pas', type: 'num', value: w.steps || '' },
      { key: 'cal', label: 'Calories actives', type: 'num', value: w.cal || '' },
      { key: 'sleep', label: 'Sommeil (heures, ex. 6,5)', type: 'num', value: w.sleep ? String(w.sleep).replace('.', ',') : '' }
    ], (v) => { const d = ensureDay(P(), ui.date); d.watch = { ...d.watch, steps: num(v.steps) || 0, cal: num(v.cal) || 0, sleep: num(v.sleep) || 0 }; },
    { note: w.auto ? 'Les pas pis les calories arrivent de ta montre : ce que tu changes ici sera remplacé au prochain envoi. Le sommeil, lui, reste à entrer à la main.' : 'Tu trouves ces chiffres dans Garmin Connect. Pour les recevoir tout seuls : Réglages, Montre Garmin.' });
    return false;
  },
  addFood: (a) => {
    const p = P(), label = MEALS.find((m) => m[0] === a.arg)[1];
    const top = p.favs.length ? `<div class="favs">${p.favs.map((f, i) => `<button type="button" data-fav="${i}">${esc(f.name)} · ${nf(f.cal)}</button>`).join('')}</div>` : '';
    ask('Ajouter — ' + label, [
      { key: 'name', label: 'Aliment ou repas', ph: 'ex. Sandwich au poulet' },
      { key: 'cal', label: 'Calories (approximatif)', type: 'num', ph: 'ex. 450' },
      { key: 'fav', label: 'Garder dans mes favoris', type: 'check' }
    ], (v) => {
      const cal = num(v.cal);
      if (!v.name || cal === null || cal < 0) return false;
      ensureDay(p, ui.date).meals[a.arg].push({ name: v.name, cal: Math.round(cal) });
      if (v.fav && !p.favs.some((f) => f.name.toLowerCase() === v.name.toLowerCase())) p.favs.push({ name: v.name, cal: Math.round(cal) });
    }, { top, ok: 'Ajouter', onFav: (i) => { ensureDay(p, ui.date).meals[a.arg].push({ ...p.favs[i] }); } });
    return false;
  },
  delFood: (a) => { ensureDay(P(), ui.date).meals[a.arg].splice(+a.i, 1); },
  likeYesterday: (a) => { const p = P(), src = getDay(p, addDays(ui.date, -1)).meals[a.arg]; ensureDay(p, ui.date).meals[a.arg].push(...src.map((x) => ({ ...x }))); },
  saveCombo: (a) => {
    const p = P(), items = getDay(p, ui.date).meals[a.arg], label = MEALS.find((m) => m[0] === a.arg)[1];
    ask('Sauvegarder ce repas', [{ key: 'name', label: 'Nom du repas', ph: 'ex. ' + label + ' de semaine' }], (v) => {
      if (!v.name) return false;
      p.combos = (p.combos || []).filter((c) => c.name.toLowerCase() !== v.name.toLowerCase());
      p.combos.push({ name: v.name, items: items.map((x) => ({ ...x })) });
    }, { note: items.map((x) => esc(x.name)).join(', ') + ' · ' + nf(items.reduce((t, x) => t + x.cal, 0)) + ' cal' });
    return false;
  },
  delCombo: (a) => { P().combos.splice(+a.arg, 1); },
  addM: () => {
    const p = P(), last = (p.measures || []).slice().sort((x, y) => x.d.localeCompare(y.d)).pop() || {};
    const f = (k) => ({ key: k[0], label: k[1] + ' (pouces)', type: 'num', ph: last[k[0]] ? String(last[k[0]]).replace('.', ',') : 'laisser vide si pas mesuré' });
    ask('Mes mensurations', [{ key: 'd', label: 'Date', type: 'date', value: today(), max: today() }].concat(MEASURES.map(f)), (v) => {
      if (!v.d || v.d > today()) return false;
      const e = { d: v.d }; let n = 0;
      for (const [k] of MEASURES) { const x = num(v[k]); if (x !== null) { if (x < 5 || x > 120) return false; e[k] = Math.round(x * 10) / 10; n++; } }
      if (!n) return false;
      p.measures = (p.measures || []).filter((x) => x.d !== v.d); p.measures.push(e);
    }, { note: 'Mesure-toi au même endroit pis au même moment de la journée, idéalement le matin. Une fois aux deux semaines, c\'est en masse.' });
    return false;
  },
  delM: (a) => { const p = P(); p.measures = (p.measures || []).filter((x) => x.d !== a.arg); },
  cnt: (a) => { const d = ensureDay(P(), a.d); d.counts = d.counts || {}; d.counts[a.arg] = Math.max(0, Math.min(99, (d.counts[a.arg] || 0) + +a.n)); },
  setCnt: (a) => {
    const p = P(), h = p.habits.find((x) => x.id === a.arg);
    ask(h.name + ' — ' + dateLabel(a.d).toLowerCase(), [{ key: 'n', label: 'Combien ce jour-là?', type: 'num', value: countOf(p, h, a.d) }], (v) => {
      const n = num(v.n); if (n === null || n < 0 || n > 99) return false;
      const d = ensureDay(p, a.d); d.counts = d.counts || {}; d.counts[h.id] = Math.round(n);
    });
    return false;
  },
  addHab: () => { habitDialog(null); return false; },
  editHab: (a) => { habitDialog(P().habits.find((x) => x.id === a.arg)); return false; },
  keepHab: (a) => { const h = P().habits.find((x) => x.id === a.arg); if (h) { h.weeks = 0; delete h.steps; delete h.step; delete h.stepWeeks; } },
  delHab: (a) => {
    const p = P(), h = p.habits.find((x) => x.id === a.arg);
    ask('Supprimer « ' + h.name + ' » ?', [], () => { p.habits = p.habits.filter((x) => x.id !== a.arg); }, { ok: 'Supprimer', danger: true, note: 'L\'historique de cette habitude ne sera plus affiché.' });
    return false;
  },
  addW: () => {
    const w = sortedW(P());
    ask('Ajouter une pesée', [
      { key: 'd', label: 'Date', type: 'date', value: today(), max: today() },
      { key: 'w', label: 'Poids (lb)', type: 'num', ph: w.length ? wf(w[w.length - 1].w) : 'ex. 210,5' }
    ], (v) => {
      const n = num(v.w);
      if (!v.d || v.d > today() || n === null || n < 50 || n > 700) return false;
      const p = P(); p.weights = p.weights.filter((x) => x.d !== v.d); p.weights.push({ d: v.d, w: Math.round(n * 10) / 10 });
    });
    return false;
  },
  delW: (a) => { const p = P(); p.weights = p.weights.filter((x) => x.d !== a.arg); },
  delFav: (a) => { P().favs.splice(+a.arg, 1); },
  saveSet: () => {
    const p = P(), n = $('#s-name'), c = $('#s-cal'), t = $('#s-tw');
    if (n && n.value.trim()) p.name = n.value.trim();
    if (c) { const cal = num(c.value); if (cal && cal >= 800 && cal <= 6000) p.goalCal = Math.round(cal); }
    if (t) { const tw = num(t.value); p.targetW = tw && tw >= 50 && tw <= 700 ? Math.round(tw * 10) / 10 : null; }
    ui.sec = null;
  },
  addFav: () => {
    ask('Nouveau favori', [
      { key: 'name', label: 'Aliment ou repas', ph: 'ex. Café 2 laits' },
      { key: 'cal', label: 'Calories (approximatif)', type: 'num', ph: 'ex. 40' }
    ], (v) => {
      const cal = num(v.cal), p = P();
      if (!v.name || cal === null || cal < 0) return false;
      if (!p.favs.some((f) => f.name.toLowerCase() === v.name.toLowerCase())) p.favs.push({ name: v.name, cal: Math.round(cal) });
    }, { ok: 'Ajouter' });
    return false;
  },
  calc: () => {
    const p = P(), c = p.calc || {}, w = sortedW(p);
    ask('Calcul calorique', [
      { key: 'sex', label: 'Sexe', type: 'select', value: c.sex || 'h', options: [['h', 'Homme'], ['f', 'Femme']] },
      { key: 'age', label: 'Âge', type: 'num', value: c.age || '' },
      { key: 'ft', label: 'Taille — pieds', type: 'num', value: c.ft || '', ph: 'ex. 5' },
      { key: 'inch', label: 'Taille — pouces', type: 'num', value: c.inch ?? '', ph: 'ex. 10' },
      { key: 'lb', label: 'Poids (lb)', type: 'num', value: w.length ? wf(w[w.length - 1].w) : (c.lb || '') },
      { key: 'act', label: 'Niveau d\'activité', type: 'select', value: c.act || '1.375', options: [['1.2', 'Peu actif (travail assis)'], ['1.375', 'Un peu actif (1 à 3 fois/sem.)'], ['1.55', 'Actif (travail physique ou 3 à 5 fois/sem.)'], ['1.725', 'Très actif']] },
      { key: 'pace', label: 'Rythme visé', type: 'select', value: c.pace || '500', options: [['0', 'Maintenir mon poids'], ['250', 'Perdre environ ½ lb par semaine'], ['500', 'Perdre environ 1 lb par semaine'], ['750', 'Perdre environ 1½ lb par semaine'], ['1000', 'Perdre environ 2 lb par semaine']] }
    ], (v) => {
      const age = num(v.age), ft = num(v.ft), inch = num(v.inch) || 0, lb = num(v.lb);
      if (!age || !ft || !lb) return false;
      p.calc = { sex: v.sex, age, ft, inch, lb, act: v.act, pace: v.pace };
      const bmr = 10 * (lb * 0.45359) + 6.25 * ((ft * 12 + inch) * 2.54) - 5 * age + (v.sex === 'h' ? 5 : -161);
      const keep = bmr * +v.act, floor = v.sex === 'h' ? 1500 : 1200, raw = Math.round((keep - +v.pace) / 10) * 10, goal = Math.max(floor, raw);
      const capped = raw < floor ? ' Pour ce rythme-là, le calcul donnait ' + nf(raw) + ' cal : c\'est trop bas pour bien manger, fait que l\'app s\'arrête à ' + nf(floor) + '. La perte sera plus lente que le rythme choisi.' : '';
      setTimeout(() => ask('Ton objectif : ' + nf(goal) + ' cal par jour', [], () => { p.goalCal = goal; },
        { ok: 'Utiliser', note: 'Maintien estimé : ' + nf(keep) + ' cal par jour.' + capped + ' C\'est une estimation (formule Mifflin-St Jeor), pas un avis médical.' }), 0);
    }, { ok: 'Calculer' });
    return false;
  },
  export: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    a.download = 'remise-en-forme-' + today() + '.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return false;
  },
  import: () => {
    const f = $('#s-file');
    f.onchange = async () => {
      try {
        const data = JSON.parse(await f.files[0].text());
        if (!data.profiles || !data.profiles.jo || !data.profiles.lori) throw new Error('format');
        ask('Remplacer les données de cet appareil ?', [], () => { S = data; }, { ok: 'Remplacer', danger: true, note: 'Les données actuelles de cet appareil seront écrasées par celles du fichier.' });
      } catch (e) { ask('Fichier illisible', [], () => {}, { ok: 'OK', note: 'Ce fichier n\'est pas une sauvegarde de l\'app.' }); }
      f.value = '';
    };
    f.click();
    return false;
  }
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled || !ACT[b.dataset.act]) return;
  if (ACT[b.dataset.act](b.dataset) !== false) { save(); render(); }
});

/* Réglages qui s'enregistrent dès qu'on les change (interrupteurs, heures, listes). */
document.addEventListener('change', (e) => {
  const el = e.target, box = el.dataset && el.dataset.part ? el.closest('.tsel') : null, p = P();
  const d = (box || el).dataset || {};
  const v = box ? box.querySelector('[data-part=h]').value + ':' + box.querySelector('[data-part=m]').value : el.type === 'checkbox' ? el.checked : el.value;
  if (d.rem) {
    const r = remOf(p), [k, sub] = d.rem.split('.');
    const val = (k === 'weighD' || k === 'waterEvery') ? +v : v;
    if (sub === undefined) r[k] = val; else if (Array.isArray(r[k])) r[k][+sub] = val; else r[k][sub] = val;
    p.rem = r;
  } else if (d.hab) {
    const [id, k] = d.hab.split('.'), h = p.habits.find((x) => x.id === id);
    if (!h) return;
    h[k] = v; if (k === 'remOn' && v && !h.remAt) h.remAt = '18:00';
  } else if (d.g && G_KEYS.includes(d.g)) {
    p.gouts = { ...(p.gouts || {}), [d.g]: cleanG(v) };
  } else if (d.p === 'burnAdd') {
    p.noBurn = !v;
  } else if (d.p === 'gourde') {
    const ml = Math.round(num(v) || 0);
    if (ml >= 100 && ml <= 5000) p.gourde = ml; else delete p.gourde;
    save(); render(); return;
  } else if (d.p === 'waterGoal') {
    p.waterGoal = Math.max(1, Math.min(20, +v || 8));
  } else return;
  save();
  if (el.type === 'checkbox' || el.tagName === 'SELECT') render();
});

/* Bouton « + 1 verre » d'une notification : ajoute le verre au profil de ce cell. */
function quickWater() {
  const k = (typeof PU !== 'undefined' && PU.cle) || S.who, d = ensureDay(S.profiles[k], today());
  d.water = Math.round(Math.min(40, d.water + 1) * 10) / 10; d.wl = 1;
  S.who = k; ui.tab = 'home'; ui.set = false; ui.sec = null; ui.date = today();
  save(); render();
}
if (new URLSearchParams(location.search).get('eau')) { history.replaceState(null, '', location.pathname); window.addEventListener('load', quickWater); }
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.act === 'water') quickWater(); });

/* ---------- Rendu ---------- */
const VIEWS = { home: viewHome, food: viewFood, habits: viewHabits, weight: viewWeight };
const TABS = [['home', 'Accueil', 'home'], ['food', 'Repas', 'food'], ['habits', 'Habitudes', 'check'], ['weight', 'Poids', 'trend']];
function render() {
  if (ui.date > today()) ui.date = today();
  const old = document.activeElement, typing = old && old.id === 'co-in' ? old.selectionStart : null; // on garde le curseur si on écrivait au coach
  $('#app').innerHTML = ui.set ? viewSet() : VIEWS[ui.tab]();
  const box = typing !== null && $('#co-in');
  if (box && !box.disabled) { box.focus(); box.setSelectionRange(typing, typing); }
  $('#tabs').innerHTML = TABS.map(([k, label, ic]) => `<button data-act="tab" data-arg="${k}" ${!ui.set && ui.tab === k ? 'aria-current="page"' : ''}>${svg(ic, 24)}${label}</button>`).join('');
}
render();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#dlg').open) render(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
