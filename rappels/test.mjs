import assert from 'node:assert/strict';
import { rappelsDus, maintenant } from './logique.mjs';
const D = '2027-01-04'; // un lundi
const jour = { water: 3, meals: { dej: [{ name: 'x', cal: 1 }], din: [], sou: [] }, habits: { a: true } };
const base = { habits: [{ id: 'a', name: 'Marche' }, { id: 'b', name: 'Eau pétillante', replaces: 'Liqueur' }], weights: [], days: { [D]: jour },
  rem: { meals: true, habits: true, weigh: true, weighD: 1 } };
const dus = (p, sent, min, dow = 1) => rappelsDus(p, sent, { date: D, min, dow });
const k = (...a) => dus(...a).map((r) => r.key);
const H = (h, m = 0) => h * 60 + m;

// Rappels à heure fixe
assert.deepEqual(k(base, {}, H(8)), ['pesee']);                                  // pesée de 7 h encore dans sa fenêtre de 2 h
assert.deepEqual(k(base, {}, H(9, 10)), []);                                     // déjeuner déjà entré, pesée hors fenêtre
assert.deepEqual(k(base, {}, H(13, 14)), ['repas-din']);
assert.deepEqual(k(base, { 'repas-din': D }, H(13, 14)), []);                    // déjà envoyé aujourd'hui
assert.deepEqual(k(base, { 'repas-din': '2027-01-03' }, H(13, 14)), ['repas-din']);
assert.deepEqual(k(base, {}, H(20, 40)), ['repas-sou', 'hab']);
assert.equal(dus(base, {}, H(20, 40))[1].body, "Il t'en reste une à cocher aujourd'hui.");
assert.deepEqual(k(base, {}, H(7, 5), 2), []);                                   // mardi : pas de pesée
assert.deepEqual(k({ ...base, weights: [{ d: D, w: 200 }] }, {}, H(7, 5)), []);  // déjà pesé
assert.deepEqual(k({ ...base, rem: {} }, {}, H(13, 14)), []);                    // rien d'activé
assert.deepEqual(k({ rem: { meals: true } }, {}, H(9)), ['repas-dej']);          // profil presque vide : pas de plantage

// Eau : rappel « boire » à intervalle
const eau = { days: { [D]: { water: 3 } }, rem: { water: true, waterEvery: 30, waterFrom: '08:00', waterTo: '20:00' } };
assert.deepEqual(k(eau, {}, H(7, 59)), []);                                      // avant la plage
assert.deepEqual(dus(eau, {}, H(8, 2))[0], { key: 'eau', mark: `${D} 480`, title: "Un verre d'eau?", body: "T'es rendu à 3 sur 8 aujourd'hui." });
assert.deepEqual(k(eau, { eau: `${D} 480` }, H(8, 7)), []);                      // même tranche : pas de doublon
assert.deepEqual(dus(eau, { eau: `${D} 480` }, H(8, 31))[0].mark, `${D} 510`);   // tranche suivante
assert.deepEqual(k(eau, { eau: `${D} 480` }, H(11, 4)), ['eau']);                // après un trou : un seul rappel, pas une rafale
assert.equal(dus(eau, { eau: `${D} 480` }, H(11, 4)).length, 1);
assert.deepEqual(dus(eau, {}, H(20, 3))[0].mark, `${D} 1200`);                   // dernière tranche à 20 h pile
assert.deepEqual(k(eau, {}, H(20, 31)), []);                                     // plage finie
assert.deepEqual(k({ ...eau, days: { [D]: { water: 8 } } }, {}, H(10)), []);     // objectif atteint
assert.deepEqual(k({ ...eau, waterGoal: 3 }, {}, H(10)), []);                    // objectif personnalisé atteint
assert.deepEqual(k({ ...eau, waterGoal: 10, days: { [D]: { water: 8 } } }, {}, H(10)), ['eau']);
const eau2h = { ...eau, rem: { ...eau.rem, waterEvery: 120 } };
assert.deepEqual(k(eau2h, {}, H(10, 20)), ['eau']);                              // tranche de 10 h, 20 min de retard : envoyé
assert.deepEqual(k(eau2h, {}, H(10, 40)), []);                                   // 40 min de retard : sauté
assert.deepEqual(k({ ...eau, rem: { ...eau.rem, waterFrom: '22:00', waterTo: '08:00' } }, {}, H(23)), []); // plage à l'envers : rien, pas de plantage

// Eau : rappel « noter »
const note = (mode) => ({ days: { [D]: { water: 2 } }, rem: { waterLog: mode, waterLogEnd: '21:00', waterLogT: ['12:00', '17:00', '21:00'] } });
assert.deepEqual(k(note('off'), {}, H(21, 5)), []);
assert.deepEqual(k(note('end'), {}, H(21, 5)), ['eau-note']);
assert.deepEqual(k(note('end'), { 'eau-note': D }, H(21, 5)), []);
assert.deepEqual(k(note('times'), {}, H(12, 3)), ['eau-note-0']);
assert.deepEqual(k(note('times'), { 'eau-note-0': D }, H(17, 1)), ['eau-note-1']);
assert.deepEqual(k({ ...note('end'), days: { [D]: { water: 8 } } }, {}, H(21, 5)), []);

// Rappel par habitude
const hab = { habits: [{ id: 'a', name: 'Marche', remOn: true, remAt: '18:00' }, { id: 'b', name: 'Eau pétillante', replaces: 'Liqueur au souper', remOn: true, remAt: '18:30' }, { id: 'c', name: 'Lecture' }], days: { [D]: { habits: { a: true } } }, rem: {} };
assert.deepEqual(k(hab, {}, H(18, 35)), ['h-b']);                                // a déjà cochée, c sans rappel
assert.equal(dus(hab, {}, H(18, 35))[0].title, 'Eau pétillante');
assert.equal(dus(hab, {}, H(18, 35))[0].body, "C'est l'heure. À la place de : Liqueur au souper.");
assert.deepEqual(k(hab, { 'h-b': D }, H(18, 40)), []);

// Habitudes à limiter pis habitudes visées quelques jours par semaine
const mix = { habits: [{ id: 'p', name: 'Pepsi', kind: 'limit', max: 1, remOn: true, remAt: '18:00' }, { id: 'm', name: 'Marche', perWeek: 2, remOn: true, remAt: '18:00' }],
  days: { '2027-01-04': { habits: { m: true } }, '2027-01-05': { habits: { m: true } }, '2027-01-06': {} }, rem: { habits: true } };
const mer = (p, min) => rappelsDus(p, {}, { date: '2027-01-06', min, dow: 3 }).map((r) => r.key);
assert.deepEqual(mer(mix, H(20, 40)), []);                                       // 2 jours sur 2 atteints lundi-mardi : plus de rappel mercredi; Pepsi jamais rappelé
assert.deepEqual(mer(mix, H(18, 10)), []);
const mix3 = { ...mix, habits: [mix.habits[0], { ...mix.habits[1], perWeek: 3 }] };                // visé 3 jours : il en manque un
assert.deepEqual(mer(mix3, H(18, 10)), ['h-m']);
assert.deepEqual(mer(mix3, H(20, 40)), ['hab']);
assert.deepEqual(rappelsDus({ ...mix, days: {} }, {}, { date: '2027-01-03', min: H(18, 10), dow: 0 }).map((r) => r.key), ['h-m']); // dimanche : la semaine va du lundi 28 au dimanche 3

// Résumé de la semaine : dimanche 19 h seulement
const hebdo = { rem: { weekly: true } };
assert.deepEqual(rappelsDus(hebdo, {}, { date: '2027-01-03', min: H(19, 4), dow: 0 }).map((r) => r.key), ['resume']);
assert.deepEqual(rappelsDus(hebdo, {}, { date: '2027-01-03', min: H(18, 55), dow: 0 }), []);
assert.deepEqual(rappelsDus(hebdo, { resume: '2027-01-03' }, { date: '2027-01-03', min: H(19, 9), dow: 0 }), []);
assert.deepEqual(rappelsDus(hebdo, {}, { date: '2027-01-04', min: H(19, 4), dow: 1 }), []);
assert.deepEqual(rappelsDus({ rem: {} }, {}, { date: '2027-01-03', min: H(19, 4), dow: 0 }), []);

assert.deepEqual(maintenant('America/Toronto', new Date('2027-01-04T18:05:00Z')), { date: D, min: H(13, 5), dow: 1 });
assert.deepEqual(maintenant('America/Toronto', new Date('2027-01-04T04:30:00Z')), { date: '2027-01-03', min: H(23, 30), dow: 0 });
console.log('logique des rappels : tous les tests passent');
