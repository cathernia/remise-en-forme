'use strict';
/* Résumé de la semaine : les réussites, pis au plus trois choses à viser la semaine suivante.
   Le ton est voulu : on nomme ce qui a marché pis le prochain pas, pas une liste de ratés. */

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const pl = (n, one, many) => n + ' ' + (n > 1 ? many : one);

function weekReport(p, monday) {
  const t = today(), all = Array.from({ length: 7 }, (_, i) => addDays(monday, i)), days = all.filter((d) => d <= t), n = days.length;
  const wins = [], next = [];
  if (!n) return { wins, next, stats: [], n, done: false };
  const D = (d) => getDay(p, d), goalW = waterGoal(p);

  // Repas pis calories
  const logged = days.filter((d) => MEALS.some(([k]) => D(d).meals[k].length));
  const budget = (d) => p.goalCal + (D(d).watch.cal || 0);
  const inTarget = logged.filter((d) => eaten(D(d)) <= budget(d));
  const avgCal = avg(logged.map((d) => eaten(D(d)))), avgOver = avg(logged.map((d) => eaten(D(d)) - budget(d)));
  if (logged.length >= Math.min(n, 5)) wins.push(`Repas notés ${logged.length === n ? 'tous les jours' : logged.length + ' jours sur ' + n}.`);
  if (inTarget.length) wins.push(`${pl(inTarget.length, 'journée', 'journées')} dans ta cible de calories${logged.length > inTarget.length ? ' sur ' + logged.length + ' notées' : ''}.`);
  if (logged.length < Math.min(n, 5)) next.push({ w: 3, t: logged.length ? `Noter tes repas plus souvent : tu l'as fait ${pl(logged.length, 'jour', 'jours')}. Vise-en ${Math.min(7, logged.length + 2)}.` : 'Noter tes repas, même à peu près : vise 3 jours pour commencer.' });
  else if (avgOver > p.goalCal * 0.1) {
    const heavy = MEALS.map(([k, label]) => ({ label, c: avg(logged.map((d) => D(d).meals[k].reduce((a, it) => a + it.cal, 0))) })).sort((a, b) => b.c - a.c)[0];
    next.push({ w: 2, t: `Tes journées notées dépassaient ta cible d'environ ${nf(avgOver)} cal en moyenne. C'est au ${heavy.label.toLowerCase().replace('collations', 'moment des collations')} que ça pèse le plus (environ ${nf(heavy.c)} cal) : commence par là.` });
  }

  // Eau
  const waterDays = days.filter((d) => D(d).water >= goalW).length, waterAvg = avg(days.map((d) => D(d).water));
  if (waterDays) wins.push(`Objectif d'eau atteint ${waterDays === n ? 'tous les jours' : pl(waterDays, 'jour', 'jours')}.`);
  if (waterAvg < goalW - 0.5 && waterDays < n) next.push({ w: 1.5, t: `Eau : t'étais à ${String(Math.round(waterAvg * 10) / 10).replace('.', ',')} verres par jour en moyenne. Vise ${Math.min(goalW, Math.floor(waterAvg) + 1)} la semaine prochaine.` });

  // Habitudes
  for (const h of p.habits) {
    const live = days.filter((d) => !h.start || d >= h.start);
    if (!live.length) continue;
    if (isLimit(h)) {
      const ok = live.filter((d) => okDay(p, h, d)).length;
      if (ok === live.length) wins.push(`${h.name} : ${pl(ok, 'jour', 'jours')} sans dépasser ton maximum.`);
      else { if (ok >= live.length / 2) wins.push(`${h.name} : ${ok} jours sur ${live.length} sans dépasser.`); next.push({ w: 2, t: `${h.name} : vise ${pl(Math.min(live.length, ok + 1), 'jour', 'jours')} sans dépasser ton maximum.` }); }
    } else {
      const sc = live.filter((d) => !!D(d).habits[h.id]).length, per = h.perWeek || 7, target = Math.min(per, per === 7 ? live.length : per);
      if (sc >= target) wins.push(`${h.name} : ${sc} fois${per < 7 ? ', objectif de ' + per + ' atteint' : ', tous les jours'}.`);
      else { if (sc) wins.push(`${h.name} : ${pl(sc, 'fois', 'fois')} cette semaine.`); if (n === 7 || sc === 0) next.push({ w: 2.5 - sc / target, t: `${h.name} : ${sc ? 'vise ' + (sc + 1) + ' fois' : 'trouve un moment pour une première fois'} la semaine prochaine.` }); }
    }
  }

  // Poids
  const ws = sortedW(p), end = addDays(monday, 6);
  const inWeek = ws.filter((x) => x.d >= monday && x.d <= end), before = ws.filter((x) => x.d < monday);
  const last = inWeek[inWeek.length - 1], ref = before.length ? before[before.length - 1] : inWeek.length > 1 ? inWeek[0] : null;
  if (last && ref) {
    const diff = ref.w - last.w;
    if (diff >= 0.3) wins.push(`Poids : ${wf(diff)} lb de moins (${wf(last.w)} lb).`);
    else if (diff > -0.3) wins.push(`Poids stable à ${wf(last.w)} lb.`);
  } else if (last) wins.push('Pesée faite cette semaine.');
  if (!last && n >= 4) next.push({ w: 1, t: 'Te peser une fois dans la semaine, le même jour pis à la même heure, pour suivre ta tendance.' });

  const steps = days.map((d) => D(d).watch.steps || 0).filter(Boolean);
  const stats = [
    { l: 'Calories', v: logged.length ? nf(avgCal) : '—', s: logged.length ? 'par jour noté' : 'rien de noté' },
    { l: 'Eau', v: String(Math.round(waterAvg * 10) / 10).replace('.', ','), s: 'verres par jour' },
    { l: 'Pas', v: steps.length ? nf(avg(steps)) : '—', s: steps.length ? 'par jour' : 'pas de données' },
    { l: 'Poids', v: last ? wf(last.w) : '—', s: last ? 'lb' : 'pas de pesée' }
  ];
  return { wins, next: next.sort((a, b) => b.w - a.w).slice(0, 3).map((x) => x.t), stats, n, done: n === 7 && end < t };
}

function weekPage() {
  const p = P(), cur = weekOf(today())[0];
  if (!ui.week || ui.week > cur) ui.week = cur;
  const r = weekReport(p, ui.week), isCur = ui.week === cur, rem = remOf(p);
  const title = 'Semaine du ' + fromIso(ui.week).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });
  return `<div class="head"><div class="ttl"><small>Résumé · ${esc(p.name)}</small><h1>Ma semaine</h1></div>
    <button class="btn soft" style="width:auto;display:flex;align-items:center;gap:4px;padding:0 14px 0 8px" data-act="back">${svg('left', 18)}Retour</button></div>
  <div class="daynav"><button class="icon" data-act="weekNav" data-arg="-7" aria-label="Semaine précédente">${svg('left')}</button>
    <span>${title}${isCur ? ' (en cours)' : ''}</span>
    <button class="icon" data-act="weekNav" data-arg="7" aria-label="Semaine suivante" ${isCur ? 'disabled' : ''}>${svg('right')}</button></div>
  <section class="card limecard" style="flex-direction:column;align-items:stretch;gap:10px"><h2>Tes réussites</h2>
    ${r.wins.length ? `<ul class="wins">${r.wins.map((w) => `<li>${svg('tick', 18, 3)}<span>${esc(w)}</span></li>`).join('')}</ul>`
      : `<p>${isCur ? 'La semaine commence. Note un repas, un verre d\'eau ou une habitude pour partir le compteur.' : 'Pas de données cette semaine-là.'}</p>`}</section>
  <section class="card"><h2>À viser la semaine prochaine</h2>
    ${r.next.length ? `<ul class="nexts">${r.next.map((x) => `<li>${svg('arrow', 18, 2.5)}<span>${esc(x)}</span></li>`).join('')}</ul>` : `<p>${r.wins.length ? 'Rien à changer. Continue comme ça.' : 'Commence par une seule chose : noter ce que tu manges pendant trois jours.'}</p>`}</section>
  <section class="card"><h2>En chiffres</h2><div class="two" style="gap:8px">${r.stats.map((s) => `<div class="stat" style="background:#F3F5FA"><span>${s.l}</span><b>${s.v}</b><span>${s.s}</span></div>`).join('')}</div>
    ${isCur && r.n < 7 ? `<p class="note">Semaine en cours : calculé sur ${pl(r.n, 'jour', 'jours')} jusqu'à aujourd'hui.</p>` : ''}</section>
  ${typeof duoWeek === 'function' ? duoWeek(ui.week) : ''}
  <section class="card"><label class="check switch"><span>M'avertir le dimanche à 19 h que mon résumé est prêt</span><input type="checkbox" data-rem="weekly" ${rem.weekly ? 'checked' : ''}></label></section>`;
}

ACT.week = () => { ui.set = true; ui.sec = 'semaine'; ui.week = weekOf(today())[0]; window.scrollTo(0, 0); };
ACT.weekNav = (a) => { const cur = weekOf(today())[0], w = addDays(ui.week || cur, +a.arg); ui.week = w > cur ? cur : w; return false; };
// weekNav change seulement l'affichage : pas besoin d'enregistrer, juste de redessiner.
document.addEventListener('click', (e) => { if (e.target.closest('[data-act=weekNav]')) render(); });
if (new URLSearchParams(location.search).get('vue') === 'semaine') { history.replaceState(null, '', location.pathname); window.addEventListener('load', () => { ACT.week(); render(); }); }
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.act === 'week') { ACT.week(); render(); } });
