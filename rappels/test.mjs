import assert from 'node:assert/strict';
import { rappelsDus, maintenant } from './logique.mjs';
const D = '2027-01-04'; // un lundi
const base = { habits: [{ id: 'a' }, { id: 'b' }], weights: [], days: { [D]: { water: 3, meals: { dej: [{ name: 'x', cal: 1 }], din: [], sou: [] }, habits: { a: true } } },
  rem: { meals: true, water: true, habits: true, weigh: true, weighD: 1 } };
const k = (p, sent, min, dow = 1) => rappelsDus(p, sent, { date: D, min, dow }).map((r) => r.key);
assert.deepEqual(k(base, {}, 8 * 60), ['pesee']);                               // 8 h : pesée (7 h, fenêtre 2 h), déjeuner pas encore dû
assert.deepEqual(k(base, {}, 9 * 60 + 10), []);                                 // déjeuner déjà entré, pesée hors fenêtre
assert.deepEqual(k(base, {}, 13 * 60 + 14), ['repas-din']);                     // dîner vide, 14 min de retard
assert.deepEqual(k(base, { 'repas-din': D }, 13 * 60 + 14), []);                // déjà envoyé aujourd'hui
assert.deepEqual(k(base, { 'repas-din': '2027-01-03' }, 13 * 60 + 14), ['repas-din']); // envoyé hier seulement
assert.deepEqual(k(base, {}, 14 * 60 + 5), ['repas-din', 'eau-1']);             // eau de 14 h, 3 verres sur 8
assert.deepEqual(k({ ...base, days: { [D]: { ...base.days[D], water: 8 } } }, {}, 14 * 60 + 5), ['repas-din']); // 8 verres : pas de rappel d'eau
assert.deepEqual(k(base, {}, 20 * 60 + 40), ['repas-sou', 'hab']);
assert.equal(rappelsDus(base, {}, { date: D, min: 20 * 60 + 40, dow: 1 })[1].body, "Il t'en reste une à cocher aujourd'hui.");
assert.deepEqual(k(base, {}, 7 * 60 + 5, 2), []);                               // mardi : pas de pesée
assert.deepEqual(k({ ...base, weights: [{ d: D, w: 200 }] }, {}, 7 * 60 + 5), []); // déjà pesé
assert.deepEqual(k({ ...base, rem: {} }, {}, 13 * 60 + 14), []);                // rien d'activé
assert.deepEqual(k({ rem: { meals: true } }, {}, 9 * 60), ['repas-dej']);       // profil presque vide : pas de plantage
assert.deepEqual(maintenant('America/Toronto', new Date('2027-01-04T18:05:00Z')), { date: D, min: 13 * 60 + 5, dow: 1 });
assert.deepEqual(maintenant('America/Toronto', new Date('2027-01-04T04:30:00Z')), { date: '2027-01-03', min: 23 * 60 + 30, dow: 0 });
console.log('logique des rappels : tous les tests passent');
