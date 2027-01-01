// Décide quels rappels sont dus pour un profil, à un moment donné. Fonction pure, testée dans test.mjs.
// Chaque rappel a une clé (key) pis une marque (mark) : une fois envoyé, on garde sent[key] = mark pour pas le renvoyer.
export const FENETRE = 120;   // minutes : un rappel à heure fixe manqué est encore envoyé jusqu'à 2 h après son heure
export const FENETRE_EAU = 30; // minutes : un rappel « boire » en retard de plus que ça est sauté (le prochain s'en vient)

const DEF = { meals: false, mealT: { dej: '09:00', din: '13:00', sou: '19:00' },
  water: false, waterEvery: 60, waterFrom: '08:00', waterTo: '20:00',
  waterLog: 'off', waterLogEnd: '21:00', waterLogT: ['12:00', '17:00', '21:00'],
  habits: false, habitsT: '20:30', weigh: false, weighD: 1, weighT: '07:00', weekly: false };
const mins = (t) => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };

// now = { date: 'AAAA-MM-JJ', min: minutes depuis minuit, dow: 0 (dimanche) à 6 }
export function rappelsDus(profil, sent, now) {
  const rem = profil.rem || {}, s = sent || {};
  const r = { ...DEF, ...rem, mealT: { ...DEF.mealT, ...(rem.mealT || {}) } };
  const day = (profil.days || {})[now.date] || {};
  const meals = day.meals || {}, out = [];
  const add = (key, time, cond, title, body) => {
    const m = mins(time);
    if (m === null || !cond) return;
    if (now.min >= m && now.min < m + FENETRE && s[key] !== now.date) out.push({ key, mark: now.date, title, body });
  };

  if (r.meals) {
    add('repas-dej', r.mealT.dej, !(meals.dej || []).length, 'Ton déjeuner', 'Rien d\'entré encore pour le déjeuner. Ça prend 10 secondes.');
    add('repas-din', r.mealT.din, !(meals.din || []).length, 'Ton dîner', 'Rien d\'entré encore pour le dîner. Ça prend 10 secondes.');
    add('repas-sou', r.mealT.sou, !(meals.sou || []).length, 'Ton souper', 'Rien d\'entré encore pour le souper. Ça prend 10 secondes.');
  }

  const w = day.water || 0, but = profil.waterGoal || 8;
  if (r.water && w < but) {
    // Rappels « boire » à intervalle régulier : on envoie seulement le plus récent, jamais une rafale de rattrapage.
    const from = mins(r.waterFrom), to = mins(r.waterTo), ev = Math.max(15, +r.waterEvery || 60);
    if (from !== null && to !== null && to >= from && now.min >= from) {
      const slot = from + Math.floor((Math.min(now.min, to) - from) / ev) * ev;
      const mark = `${now.date} ${slot}`;
      if (now.min - slot < Math.min(ev, FENETRE_EAU) && s.eau !== mark) out.push({ key: 'eau', mark, title: 'Un verre d\'eau?', body: `T'es rendu à ${w} sur ${but} aujourd'hui.` });
    }
  }
  if (w < but) {
    const body = `T'as ${w} sur ${but} de noté aujourd'hui. Manque-t-il des verres?`;
    if (r.waterLog === 'end') add('eau-note', r.waterLogEnd, true, 'As-tu noté ton eau?', body);
    if (r.waterLog === 'times') (r.waterLogT || []).slice(0, 3).forEach((t, i) => add('eau-note-' + i, t, true, 'As-tu noté ton eau?', body));
  }

  // Habitudes « à faire » seulement (celles « à limiter » ont un compteur, pas de case à cocher).
  // Une habitude visée quelques jours par semaine arrête de rappeler une fois son nombre atteint.
  const faites = day.habits || {};
  const lundi = new Date(now.date + 'T00:00:00Z'); lundi.setUTCDate(lundi.getUTCDate() - ((now.dow + 6) % 7));
  const semaine = Array.from({ length: 7 }, (_, i) => { const d = new Date(lundi); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });
  const score = (h) => semaine.filter((d) => d <= now.date && (((profil.days || {})[d] || {}).habits || {})[h.id]).length;
  const aFaire = (profil.habits || []).filter((h) => h.kind !== 'limit' && !faites[h.id] && score(h) < (h.perWeek || 7));
  if (r.habits) {
    const reste = aFaire.length;
    add('hab', r.habitsT, reste > 0, 'Tes habitudes', reste === 1 ? 'Il t\'en reste une à cocher aujourd\'hui.' : `Il t'en reste ${reste} à cocher aujourd'hui.`);
  }
  for (const h of aFaire) {
    if (h.remOn) add('h-' + h.id, h.remAt || '18:00', true, h.name, h.replaces ? `C'est l'heure. À la place de : ${h.replaces}.` : 'C\'est l\'heure. Coche-la quand c\'est fait.');
  }

  if (r.weigh) {
    const fait = (profil.weights || []).some((x) => x.d === now.date);
    add('pesee', r.weighT, +r.weighD === now.dow && !fait, 'Jour de pesée', 'Monte sur la balance pis entre ton poids.');
  }
  // Résumé de la semaine : le dimanche à 19 h. La clé « resume » sert aussi d'étiquette, pour ouvrir le résumé au clic.
  if (r.weekly) add('resume', '19:00', now.dow === 0, 'Ton résumé de la semaine', 'Viens voir tes réussites pis quoi viser la semaine prochaine.');
  return out;
}

export function maintenant(tz, d = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, min: +parts.hour * 60 + +parts.minute, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday) };
}
