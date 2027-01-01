'use strict';
/* Ce qui se fait à deux : le défi commun pis le résumé de la semaine du couple.
   Le défi (son nom, sa cible, ses dates) est rangé dans le profil « jo » pour que les deux cells voient le même.
   Les contributions, elles, restent dans les données de chacun : compteur du jour (days[date].duo), pesées, verres d'eau. */

const DUO_TYPES = { ens: 'Une activité faite ensemble', count: 'Un compteur, chacun sa part', lb: 'Des livres perdues à deux', eau: 'Des verres d\'eau à deux' };
const duo = () => S.profiles.jo.duo || null;
const KEYS = ['jo', 'lori'];
// « ens » : une activité faite ensemble. Une seule entrée compte pour le couple, peu importe qui la note.
const duoTaps = (d) => d.type === 'count' || d.type === 'ens';

function duoPart(p, d) {
  const t = today(), end = d.end < t ? d.end : t;
  const days = []; for (let x = d.start; x <= end; x = addDays(x, 1)) days.push(x);
  if (d.type === 'eau') return days.reduce((a, x) => a + (getDay(p, x).water || 0), 0);
  if (duoTaps(d)) return days.reduce((a, x) => a + ((getDay(p, x).duo || {})[d.id] || 0), 0);
  // Livres perdues : de la dernière pesée au départ du défi (ou la première après) jusqu'à la plus récente dans le défi.
  const ws = sortedW(p).filter((w) => w.d <= d.end), before = ws.filter((w) => w.d <= d.start), inn = ws.filter((w) => w.d > d.start);
  const ref = before.length ? before[before.length - 1] : inn[0], last = inn[inn.length - 1];
  return ref && last && last !== ref ? Math.max(0, Math.round((ref.w - last.w) * 10) / 10) : 0;
}
function duoState() {
  const d = duo(); if (!d) return null;
  const parts = KEYS.map((k) => ({ k, name: S.profiles[k].name, v: duoPart(S.profiles[k], d) }));
  const total = Math.round(parts.reduce((a, x) => a + x.v, 0) * 10) / 10, t = today();
  const left = Math.round((fromIso(d.end) - fromIso(t)) / 86400000);
  return { d, parts, total, pct: Math.max(0, Math.min(100, (total / d.target) * 100)), won: total >= d.target, over: t > d.end, left };
}
const duoNum = (d, v) => (d.type === 'lb' ? wf(v) + ' lb' : nf(v));

// Carte sur l'accueil
function duoCard() {
  const s = duoState();
  if (!s) return `<button class="card weekbtn" data-act="duoNew"><span><b>Un défi à deux</b><span class="mute">Un objectif commun pour toi pis ${esc(S.profiles[S.who === 'jo' ? 'lori' : 'jo'].name)}</span></span>${svg('right', 18)}</button>`;
  const { d } = s, fin = s.won ? 'Défi réussi, bravo à vous deux.' : s.over ? 'Défi terminé. Vous vous êtes rendus à ' + duoNum(d, s.total) + '.' : s.left === 0 ? 'Dernier jour' : 'Reste ' + pl(s.left, 'jour', 'jours');
  return `<section class="card duo ${s.won ? 'won' : ''}"><div class="row"><div class="lab">Défi à deux</div>
      <button class="icon ghost" style="width:36px;height:36px;margin:-8px -8px -8px 0" data-act="duoEdit" aria-label="Modifier le défi">${svg('pencil', 16)}</button></div>
    <div class="row" style="align-items:baseline"><h2 style="min-width:0">${esc(d.name)}</h2><b class="big" style="font-size:22px;white-space:nowrap">${duoNum(d, s.total)} <small>/ ${duoNum(d, d.target)}</small></b></div>
    <div class="bar" style="height:12px"><i style="width:${s.pct}%"></i></div>
    <div class="row mute"><span>${d.type === 'ens' ? esc(s.parts.map((x) => x.name).join(' pis ')) + ', ensemble' : s.parts.map((x) => esc(x.name) + ' ' + duoNum(d, x.v)).join(' · ')}</span><span>${fin}</span></div>
    ${duoTaps(d) && !s.over ? `<div class="row" style="justify-content:flex-end;gap:6px">
      <button class="icon soft" data-act="duoAdd" data-n="-1" aria-label="Enlever un" ${(d.type === 'ens' ? s.total : (getDay(P(), today()).duo || {})[d.id] || 0) > 0 ? '' : 'disabled'}>${svg('minus', 18, 2.5)}</button>
      <button class="btn dark" style="width:auto;padding:0 18px" data-act="duoAdd" data-n="1">${d.type === 'ens' ? '+ 1 ensemble' : '+ 1 pour ' + esc(P().name)}</button></div>` : ''}
    ${s.over || s.won ? `<button class="btn soft" data-act="duoNew">Lancer un nouveau défi</button>` : ''}</section>`;
}

function duoDialog(edit) {
  const d = edit ? duo() : null;
  ask(d ? 'Modifier le défi' : 'Nouveau défi à deux', [
    { key: 'name', label: 'Nom du défi', ph: 'ex. 20 marches à deux', value: d ? d.name : '' },
    { key: 'type', label: 'On compte quoi?', type: 'select', value: d ? d.type : 'ens', options: Object.entries(DUO_TYPES) },
    { key: 'target', label: 'Cible à atteindre ensemble', type: 'num', value: d ? d.target : '', ph: 'ex. 20' },
    { key: 'days', label: 'Durée', type: 'select', value: d ? Math.round((fromIso(d.end) - fromIso(d.start)) / 86400000) + 1 : 28, options: [[7, '1 semaine'], [14, '2 semaines'], [21, '3 semaines'], [28, '4 semaines'], [42, '6 semaines'], [56, '8 semaines'], [84, '12 semaines']] }
  ], (v) => {
    const target = num(v.target);
    if (!v.name || !target || target <= 0 || target > 100000) return false;
    const start = d ? d.start : today();
    S.profiles.jo.duo = { id: d ? d.id : uid(), name: v.name, type: v.type, target: Math.round(target * 10) / 10, start, end: addDays(start, +v.days - 1) };
  }, { ok: d ? 'Enregistrer' : 'Lancer le défi', note: 'Activité faite ensemble : un de vous deux tape « + 1 » pis ça compte pour le couple (une marche à deux, un souper maison). Compteur : chacun tape « + 1 » pour sa part, pis on additionne. Les livres pis les verres d\'eau se comptent tout seuls à partir de vos pesées pis de votre eau.' });
}

ACT.duoNew = () => { duoDialog(false); return false; };
ACT.duoEdit = () => { duoDialog(true); return false; };
ACT.duoAdd = (a) => {
  const d = duo(); if (!d) return false;
  const n = +a.n, bump = (p, date) => { const day = ensureDay(p, date); day.duo = day.duo || {}; day.duo[d.id] = Math.max(0, Math.min(99, (day.duo[d.id] || 0) + n)); };
  if (n > 0 || d.type !== 'ens') { bump(P(), today()); return; }
  // Retirer une entrée « ensemble » : la plus récente, chez soi d'abord, sinon chez l'autre (celui qui l'avait notée).
  const order = [S.who, S.who === 'jo' ? 'lori' : 'jo'];
  for (let x = today(); x >= d.start; x = addDays(x, -1)) {
    const k = order.find((key) => ((getDay(S.profiles[key], x).duo || {})[d.id] || 0) > 0);
    if (k) { bump(S.profiles[k], x); return; }
  }
  return false;
};

// Section « À deux » du résumé de la semaine
function duoWeek(monday) {
  const rows = KEYS.map((k) => ({ p: S.profiles[k], r: weekReport(S.profiles[k], monday) }));
  if (!rows.every((x) => x.r.n)) return '';
  const t = today(), days = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((x) => x <= t), end = addDays(monday, 6);
  const lbs = rows.map(({ p }) => { const ws = sortedW(p), bef = ws.filter((w) => w.d < monday), inn = ws.filter((w) => w.d >= monday && w.d <= end); const ref = bef.length ? bef[bef.length - 1] : inn[0], last = inn[inn.length - 1]; return ref && last && ref !== last ? ref.w - last.w : null; });
  const lb = lbs.every((x) => x === null) ? null : lbs.reduce((a, x) => a + (x || 0), 0);
  const eau = rows.reduce((a, { p }) => a + days.reduce((b, x) => b + (getDay(p, x).water || 0), 0), 0);
  const hab = rows.reduce((a, { p }) => a + p.habits.reduce((b, h) => b + (isLimit(h) ? 0 : days.filter((x) => !!getDay(p, x).habits[h.id]).length), 0), 0);
  const s = duoState(), wins = rows.reduce((a, x) => a + x.r.wins.length, 0);
  const lines = [];
  if (lb !== null && lb >= 0.3) lines.push(`${wf(lb)} lb de moins à vous deux.`);
  if (hab) lines.push(`${pl(hab, 'habitude cochée', 'habitudes cochées')} à vous deux.`);
  if (eau) lines.push(`${nf(eau)} verres d'eau à vous deux.`);
  if (s && !s.over) lines.push(`Défi « ${s.d.name} » : ${duoNum(s.d, s.total)} sur ${duoNum(s.d, s.d.target)}${s.won ? ', réussi' : ''}.`);
  return `<section class="card darkcard" style="flex-direction:column;align-items:stretch;gap:10px"><h2>Votre semaine à deux</h2>
    <div class="two" style="gap:8px">${rows.map(({ p, r }) => `<div class="stat" style="background:#2A3150"><span style="color:#C9CEE0">${esc(p.name)}</span><b style="color:#C6F24E">${r.wins.length}</b><span style="color:#C9CEE0">${r.wins.length > 1 ? 'réussites' : 'réussite'}</span></div>`).join('')}</div>
    ${lines.length ? `<ul class="wins">${lines.map((x) => `<li>${svg('tick', 18, 3)}<span>${esc(x)}</span></li>`).join('')}</ul>` : `<p>${wins ? '' : 'Rien de noté à deux cette semaine-là.'}</p>`}</section>`;
}
