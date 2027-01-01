// Décide quels rappels sont dus pour un profil, à un moment donné. Fonction pure, testée dans test.mjs.
export const FENETRE = 120; // minutes : un rappel manqué (envoi en retard) est encore envoyé jusqu'à 2 h après son heure

const DEF = { meals: false, mealT: { dej: '09:00', din: '13:00', sou: '19:00' }, water: false, waterT: ['10:00', '14:00', '17:00'], habits: false, habitsT: '20:30', weigh: false, weighD: 1, weighT: '07:00' };
const mins = (t) => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };

// now = { date: 'AAAA-MM-JJ', min: minutes depuis minuit, dow: 0 (dimanche) à 6 }
export function rappelsDus(profil, sent, now) {
  const r = { ...DEF, ...(profil.rem || {}) };
  r.mealT = { ...DEF.mealT, ...((profil.rem || {}).mealT || {}) };
  const day = (profil.days || {})[now.date] || {};
  const meals = day.meals || {}, out = [];
  const add = (key, time, cond, title, body) => {
    const m = mins(time);
    if (m === null || !cond) return;
    if (now.min >= m && now.min < m + FENETRE && (sent || {})[key] !== now.date) out.push({ key, title, body });
  };
  if (r.meals) {
    add('repas-dej', r.mealT.dej, !(meals.dej || []).length, 'Ton déjeuner', 'Rien d\'entré encore pour le déjeuner. Ça prend 10 secondes.');
    add('repas-din', r.mealT.din, !(meals.din || []).length, 'Ton dîner', 'Rien d\'entré encore pour le dîner. Ça prend 10 secondes.');
    add('repas-sou', r.mealT.sou, !(meals.sou || []).length, 'Ton souper', 'Rien d\'entré encore pour le souper. Ça prend 10 secondes.');
  }
  if (r.water) {
    const w = day.water || 0;
    (r.waterT || []).slice(0, 3).forEach((t, i) => add('eau-' + i, t, w < 8, 'Un verre d\'eau?', `T'es rendu à ${w} sur 8 aujourd'hui.`));
  }
  if (r.habits) {
    const reste = (profil.habits || []).filter((h) => !(day.habits || {})[h.id]).length;
    add('hab', r.habitsT, reste > 0, 'Tes habitudes', reste === 1 ? 'Il t\'en reste une à cocher aujourd\'hui.' : `Il t'en reste ${reste} à cocher aujourd'hui.`);
  }
  if (r.weigh) {
    const fait = (profil.weights || []).some((x) => x.d === now.date);
    add('pesee', r.weighT, +r.weighD === now.dow && !fait, 'Jour de pesée', 'Monte sur la balance pis entre ton poids.');
  }
  return out;
}

export function maintenant(tz, d = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, min: +parts.hour * 60 + +parts.minute, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday) };
}
