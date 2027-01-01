'use strict';
/* Bilan personnel pis suggestions d'habitudes à paliers.
   Les chiffres sont des estimations par formule (Mifflin-St Jeor pour les calories) pis des repères généraux : pas un avis médical. */

const FOCUS = [['poids', 'Perdre du poids'], ['bouger', 'Bouger plus'], ['manger', 'Mieux manger'], ['dormir', 'Mieux dormir'], ['stress', 'Moins de stress']];
const PACES = [['0', 'Maintenir mon poids'], ['250', 'Perdre environ ½ lb par semaine'], ['500', 'Perdre environ 1 lb par semaine'], ['750', 'Perdre environ 1½ lb par semaine'], ['1000', 'Perdre environ 2 lb par semaine']];
const ACTS = [['1.2', 'Peu actif (travail assis)'], ['1.375', 'Un peu actif (1 à 3 fois/sem.)'], ['1.55', 'Actif (travail physique ou 3 à 5 fois/sem.)'], ['1.725', 'Très actif']];
const STEP_WEEKS = 2;

// Suggestions : « do » = à faire (paliers en jours par semaine), « limit » = à limiter (paliers en maximum par jour, calculés selon la consommation actuelle).
const SUGS = [
  { id: 'marche', name: 'Marche de 20 minutes', kind: 'do', tags: ['bouger', 'poids', 'stress'], steps: [1, 2, 3, 4, 5], why: 'Le plus simple pour recommencer à bouger. Le rythme compte moins que la régularité.' },
  { id: 'entrainement', name: 'Séance d\'entraînement', kind: 'do', tags: ['bouger', 'poids'], steps: [1, 2, 3], why: 'Une séance suivie sur ta montre. Une par semaine au début, c\'est déjà un bon départ.' },
  { id: 'etirements', name: 'Étirements de 5 minutes', kind: 'do', tags: ['bouger', 'stress'], steps: [2, 3, 5, 7], why: 'Court, faisable au lever ou devant la télé.' },
  { id: 'liqueur', name: 'Liqueur', kind: 'limit', tags: ['poids', 'manger'], unit: 'canettes ou verres', why: 'Une canette par jour, c\'est environ 150 calories. La baisser une à la fois passe mieux que tout couper d\'un coup.' },
  { id: 'sucre', name: 'Collations sucrées', kind: 'limit', tags: ['poids', 'manger'], unit: 'collations', why: 'Chocolat, biscuits, chips : en compter le nombre aide déjà à en prendre moins.' },
  { id: 'legumes', name: 'Légumes au souper', kind: 'do', tags: ['manger', 'poids'], steps: [2, 4, 6, 7], why: 'Une portion de légumes remplit l\'assiette pour peu de calories.' },
  { id: 'proteines', name: 'Déjeuner avec des protéines', kind: 'do', tags: ['manger', 'poids'], steps: [2, 4, 6, 7], why: 'Œufs, yogourt grec, beurre d\'arachide : ça tient plus longtemps qu\'un déjeuner sucré.' },
  { id: 'fruit', name: 'Un fruit par jour', kind: 'do', tags: ['manger'], steps: [3, 5, 7], why: 'Une collation facile qui remplace quelque chose de plus sucré.' },
  { id: 'lunch', name: 'Préparer mon lunch', kind: 'do', tags: ['manger', 'poids'], steps: [1, 2, 3, 5], why: 'Un lunch de la maison, c\'est souvent la moitié des calories d\'un dîner au resto.' },
  { id: 'soir', name: 'Rien manger après 20 h', kind: 'do', tags: ['poids', 'manger', 'dormir'], steps: [2, 4, 6, 7], why: 'Le grignotage du soir, c\'est souvent de l\'habitude plus que de la faim.' },
  { id: 'alcool', name: 'Consommations d\'alcool', kind: 'limit', tags: ['poids', 'dormir'], unit: 'consommations', why: 'Une bière, c\'est environ 150 calories, pis l\'alcool dérange le sommeil.' },
  { id: 'reveil', name: 'Un verre d\'eau au réveil', kind: 'do', tags: ['manger'], steps: [3, 5, 7], why: 'Un geste facile à accrocher à ta routine du matin.' },
  { id: 'coucher', name: 'Couché avant 23 h', kind: 'do', tags: ['dormir', 'stress', 'poids'], steps: [2, 4, 5, 7], why: 'Le manque de sommeil augmente la faim pis rend tout le reste plus dur.' },
  { id: 'ecran', name: 'Pas d\'écran 30 minutes avant de dormir', kind: 'do', tags: ['dormir', 'stress'], steps: [2, 4, 6, 7], why: 'Ça aide à s\'endormir plus vite.' },
  { id: 'calme', name: 'Cinq minutes de calme', kind: 'do', tags: ['stress', 'dormir'], steps: [2, 4, 7], why: 'Respiration, silence ou dehors, sans cell. Cinq minutes suffisent pour commencer.' }
];

const stepLabel = (h, n) => (isLimit(h) ? (n === 0 ? 'aucun' : 'maximum ' + n + ' par jour') : n >= 7 ? 'tous les jours' : n + ' fois par semaine');

// Les chiffres du bilan, calculés à partir des réponses.
function bilanCalc(b) {
  const kg = b.lb * 0.45359, cm = (b.ft * 12 + (b.inch || 0)) * 2.54, m = cm / 100;
  const bmr = 10 * kg + 6.25 * cm - 5 * b.age + (b.sex === 'h' ? 5 : -161);
  const keep = bmr * +b.act, floor = b.sex === 'h' ? 1500 : 1200, raw = Math.round((keep - +b.pace) / 10) * 10;
  const bmi = kg / (m * m), lo = (18.5 * m * m) / 0.45359, hi = (24.9 * m * m) / 0.45359;
  return { bmr, keep, goal: Math.max(floor, raw), capped: raw < floor, floor, bmi, lo, hi,
    water: Math.max(6, Math.min(12, Math.round((kg * 30) / 250))),
    perWeek: Math.max(0, (keep - Math.max(floor, raw)) / 500) };
}

// Résultat d'un palier fini : combien de fois réussi, pis si c'est assez (80 %) pour monter.
function stepStats(p, h) {
  const total = (h.weeks || STEP_WEEKS) * 7, t = today();
  const days = Array.from({ length: total }, (_, i) => addDays(h.start, i)).filter((d) => d <= t);
  if (isLimit(h)) { const ok = days.filter((d) => okDay(p, h, d)).length; return { rate: days.length ? ok / days.length : 0, text: ok + ' jours sur ' + days.length + ' sans dépasser' }; }
  const done = days.filter((d) => !!getDay(p, d).habits[h.id]).length, target = (h.perWeek || 7) * (h.weeks || STEP_WEEKS);
  return { rate: Math.min(1, done / target), text: done + ' fois sur ' + target + ' visées' };
}
function setStep(h, i) {
  h.step = i; h.start = today(); h.weeks = h.stepWeeks || STEP_WEEKS;
  if (isLimit(h)) h.max = h.steps[i]; else h.perWeek = h.steps[i];
}
// Encadré affiché à la fin d'un palier (appelé par l'onglet Habitudes).
function stepEndCard(p, h) {
  const s = stepStats(p, h), ok = s.rate >= 0.8, next = h.step + 1 < h.steps.length ? h.steps[h.step + 1] : null, w = h.stepWeeks || STEP_WEEKS;
  const up = next === null ? '' : `<button class="btn ${ok ? '' : 'soft'}" data-act="stepHab" data-arg="${h.id}" data-n="1">Passer à ${stepLabel(h, next)}</button>`;
  const stay = `<button class="btn ${ok && next !== null ? 'soft' : ''}" data-act="stepHab" data-arg="${h.id}" data-n="0">Rester ici ${w} semaines de plus</button>`;
  const keep = `<button class="btn soft" data-act="keepHab" data-arg="${h.id}">Garder comme ça, sans durée</button>`;
  const msg = next === null ? (ok ? 'Dernier palier réussi. T\'as monté toute l\'échelle.' : 'Dernier palier, encore un peu difficile.')
    : ok ? 'Ça a bien été. Prêt pour le palier suivant?' : 'Ça a été plus difficile. Rien ne presse : reste à ce palier le temps qu\'il devienne facile.';
  return `<div class="done ${ok ? '' : 'soft'}"><b>Palier ${h.step + 1} de ${h.steps.length} terminé : ${s.text}</b><span class="mute">${msg}</span>
    ${ok ? up + stay : stay + up}${next === null || ok ? keep : ''}</div>`;
}

function askBilan() {
  const p = P(), c = p.bilan || p.calc || {}, w = sortedW(p);
  const f = [
    { key: 'sex', label: 'Sexe', type: 'select', value: c.sex || 'h', options: [['h', 'Homme'], ['f', 'Femme']] },
    { key: 'age', label: 'Âge', type: 'num', value: c.age || '' },
    { key: 'ft', label: 'Taille — pieds', type: 'num', value: c.ft || '', ph: 'ex. 5' },
    { key: 'inch', label: 'Taille — pouces', type: 'num', value: c.inch ?? '', ph: 'ex. 10' },
    { key: 'lb', label: 'Poids actuel (lb)', type: 'num', value: w.length ? wf(w[w.length - 1].w) : (c.lb || '') },
    { key: 'act', label: 'Niveau d\'activité', type: 'select', value: c.act || '1.375', options: ACTS },
    { key: 'pace', label: 'Rythme visé', type: 'select', value: c.pace || '500', options: PACES }
  ].concat(FOCUS.map(([k, label]) => ({ key: 'f_' + k, label, type: 'check', value: (c.focus || ['poids']).includes(k) })));
  ask('Mon bilan', f, (v) => {
    const age = num(v.age), ft = num(v.ft), inch = num(v.inch) || 0, lb = num(v.lb);
    if (!age || age < 16 || age > 100 || !ft || ft < 3 || ft > 7 || inch < 0 || inch >= 12 || !lb || lb < 70 || lb > 700) return false;
    p.bilan = { sex: v.sex, age, ft, inch, lb, act: v.act, pace: v.pace, focus: FOCUS.map(([k]) => k).filter((k) => v['f_' + k]), at: today() };
    p.calc = { sex: v.sex, age, ft, inch, lb, act: v.act, pace: v.pace };
  }, { ok: 'Voir mon bilan', note: 'Coche ce que tu veux améliorer : ça sert à choisir les suggestions. Tes réponses restent dans ton profil.' });
}

function planPage() {
  const p = P(), b = p.bilan;
  if (!b) return `<section class="card"><h2>Ton bilan personnel</h2>
    <p class="mute">Réponds à quelques questions (âge, taille, poids, niveau d'activité) pis l'app calcule tes repères : calories, poids santé, eau. Ensuite, elle te suggère des habitudes à partir doucement, par paliers.</p>
    <button class="btn" data-act="bilan">Faire mon bilan</button>
    <p class="note">Ce sont des estimations par formule pis des conseils généraux, pas un avis médical. Si t'as une condition de santé ou des médicaments, parles-en à ton médecin avant de changer ton alimentation.</p></section>`;
  const c = bilanCalc(b), w = sortedW(p), cur = w.length ? w[w.length - 1].w : b.lb;
  const where = c.bmi < 18.5 ? 'sous la fourchette santé' : c.bmi < 25 ? 'dans la fourchette santé' : c.bmi < 30 ? 'au-dessus de la fourchette santé' : 'bien au-dessus de la fourchette santé';
  const tg = p.targetW, weeks = tg && cur > tg && c.perWeek > 0 ? Math.ceil((cur - tg) / c.perWeek) : null;
  const when = weeks ? fromIso(addDays(today(), weeks * 7)).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' }) : '';
  const mine = p.habits.map((h) => h.name.toLowerCase()), focus = b.focus && b.focus.length ? b.focus : ['poids'];
  const sugs = SUGS.filter((s) => !mine.includes(s.name.toLowerCase())).map((s) => ({ s, n: s.tags.filter((t) => focus.includes(t)).length })).filter((x) => x.n > 0).sort((a, z) => z.n - a.n).slice(0, 6).map((x) => x.s);
  const enCours = p.habits.filter((h) => h.steps && h.weeks).length;
  return `<section class="card"><div class="row"><h2>Tes repères</h2><span class="mute">Bilan du ${fromIso(b.at).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })}</span></div>
    <div class="three" style="gap:12px"><div class="stat" style="background:#F3F5FA"><span>Maintien</span><b>${nf(c.keep)}</b><span>cal par jour</span></div>
      <div class="stat blue"><span>Ta cible</span><b>${nf(c.goal)}</b><span>cal par jour</span></div>
      <div class="stat" style="background:#19C2D6"><span style="color:#10162F">Eau</span><b>${c.water}</b><span style="color:#10162F">verres par jour</span></div></div>
    <p class="note">Le maintien, c'est ce que ton corps dépense dans une journée, estimé selon ton âge, ta taille, ton poids pis ton activité (à environ 10 % près). ${c.capped ? 'Pour le rythme choisi, le calcul descendait sous ' + nf(c.floor) + ' cal : l\'app s\'arrête là, pis la perte sera plus lente.' : +b.pace ? 'Ta cible vise environ ' + String(Math.round(c.perWeek * 10) / 10).replace('.', ',') + ' lb de moins par semaine.' : ''}</p>
    <div class="acts"><button class="btn ${p.goalCal === c.goal ? 'soft' : ''}" data-act="useCal" data-arg="${c.goal}" ${p.goalCal === c.goal ? 'disabled' : ''}>${p.goalCal === c.goal ? 'Calories : déjà réglé' : 'Utiliser ' + nf(c.goal) + ' cal'}</button>
      <button class="btn ${waterGoal(p) === c.water ? 'soft' : ''}" data-act="useWater" data-arg="${c.water}" ${waterGoal(p) === c.water ? 'disabled' : ''}>${waterGoal(p) === c.water ? 'Eau : déjà réglé' : 'Utiliser ' + c.water + ' verres'}</button></div></section>
  <section class="card"><h2>Ton poids</h2>
    <p>Pour ta grandeur, la fourchette de poids santé va d'environ <b>${nf(c.lo)} à ${nf(c.hi)} lb</b>. À ${wf(cur)} lb, t'es ${where}.</p>
    ${tg ? (tg < c.lo ? `<p class="note" style="color:#8A2E00">Ton poids visé (${wf(tg)} lb) est sous cette fourchette. Vise plutôt un poids à l'intérieur, ou parles-en à un professionnel de la santé.</p>`
      : weeks ? `<p>À ce rythme-là, tu serais à ton poids visé de ${wf(tg)} lb vers <b>${when}</b>, soit dans environ ${weeks} semaines.</p>` : '') : `<button class="btn soft" data-act="sec" data-arg="obj">Fixer mon poids visé</button>`}
    <p class="note">Cette fourchette vient de l'indice de masse corporelle. C'est un repère général : il tient pas compte de la masse musculaire ni de la morphologie.</p></section>
  <section class="card"><h2>Suggestions pour toi</h2>
    <p class="mute">Pars-en une ou deux à la fois. Chaque palier dure ${STEP_WEEKS} semaines; à la fin, l'app te demande si tu veux monter ou rester.</p>
    ${enCours >= 2 ? `<p class="note" style="color:#8A2E00">T'as déjà ${enCours} habitudes en progression. Attends qu'elles soient faciles avant d'en ajouter une autre.</p>` : ''}
    ${sugs.length ? sugs.map((s) => `<div class="sugg"><div><b>${esc(s.name)}</b><span class="mute">${esc(s.why)}</span>
      <span class="note">${s.kind === 'limit' ? 'Paliers : une de moins à la fois, à partir de ce que tu prends maintenant.' : 'Paliers : ' + s.steps.map((n) => (n >= 7 ? 'tous les jours' : n)).join(' → ') + (s.steps[s.steps.length - 1] >= 7 ? '' : ' fois par semaine')}</span></div>
      <button class="btn dark" style="width:auto;padding:0 14px" data-act="startSug" data-arg="${s.id}">Commencer</button></div>`).join('') : `<div class="empty">T'as déjà toutes les suggestions qui vont avec tes objectifs.</div>`}</section>
  <button class="btn soft" data-act="bilan">Refaire mon bilan</button>
  <p class="note">Estimations par formule pis conseils généraux de saines habitudes, pas un avis médical.</p>`;
}

ACT.bilan = () => { askBilan(); return false; };
ACT.useCal = (a) => { P().goalCal = +a.arg; };
ACT.useWater = (a) => { P().waterGoal = +a.arg; };
ACT.stepHab = (a) => { const h = P().habits.find((x) => x.id === a.arg); if (h && h.steps) setStep(h, Math.min(h.steps.length - 1, (h.step || 0) + +a.n)); };
ACT.startSug = (a) => {
  const s = SUGS.find((x) => x.id === a.arg), p = P();
  const add = (steps) => { const h = { id: uid(), name: s.name, kind: s.kind, steps, stepWeeks: STEP_WEEKS, replaces: '' }; setStep(h, 0); p.habits.push(h); ui.set = false; ui.sec = null; ui.tab = 'habits'; };
  if (s.kind !== 'limit') { add(s.steps.slice()); return; }
  ask(s.name, [{ key: 'cur', label: 'Combien t\'en prends par jour, en moyenne, ces temps-ci?', type: 'select', value: 2, options: [1, 2, 3, 4, 5, 6].map((n) => [n, n + ' ' + s.unit]) }], (v) => {
    const cur = +v.cur; add(cur <= 1 ? [1, 0] : Array.from({ length: cur }, (_, i) => cur - 1 - i));
  }, { ok: 'Commencer', note: 'Le premier palier part juste en dessous de ce que tu prends maintenant, pis descend d\'un à la fois. Tu peux t\'arrêter au palier qui te convient.' });
  return false;
};
