'use strict';
/* Étape 3 : rappels par notification. Les réglages (quoi, à quelle heure) vivent dans le profil, donc ils sont synchronisés.
   L'abonnement aux notifications, lui, est propre à chaque cell : il est rangé dans la table « push_subs ». */

const REM_DEF = { meals: false, mealT: { dej: '09:00', din: '13:00', sou: '19:00' }, water: false, waterT: ['10:00', '14:00', '17:00'], habits: false, habitsT: '20:30', weigh: false, weighD: 1, weighT: '07:00' };
const PU = { ok: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, sub: null, cle: null, err: '', busy: false };
try { PU.cle = (JSON.parse(localStorage.getItem('ref-device')) || {}).cle || null; } catch (e) { /* pas encore choisi */ }

function remOf(p) {
  const r = p.rem || {};
  return { ...REM_DEF, ...r, mealT: { ...REM_DEF.mealT, ...(r.mealT || {}) }, waterT: (r.waterT || REM_DEF.waterT).slice(0, 3) };
}
const b64ToU8 = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

function pushCardInner() {
  const p = P(), r = remOf(p), other = S.profiles[PU.cle] ? S.profiles[PU.cle].name : '';
  let top;
  if (!CFG.vapid) top = `<p class="mute">Les rappels sont pas encore configurés.</p>`;
  else if (!PU.ok) top = `<p class="mute">Ce navigateur supporte pas les notifications. Ouvre l'app à partir de Chrome pis ajoute-la à l'écran d'accueil.</p>`;
  else if (!SY.user) top = `<p class="mute">Connecte d'abord la synchro (section Synchronisation), les rappels en ont besoin.</p>`;
  else if (PU.sub && PU.cle === S.who) top = `<p class="mute">Ce cell reçoit les rappels de ${esc(p.name)}.</p>
    <div class="acts"><button class="btn soft" data-act="pushTest">Tester l'affichage</button><button class="btn soft" data-act="pushOff">Désactiver ici</button></div>`;
  else if (PU.sub) top = `<p class="mute">Ce cell reçoit présentement les rappels de ${esc(other)}.</p><button class="btn soft" data-act="pushOn">Recevoir ceux de ${esc(p.name)} à la place</button>`;
  else top = `<p class="mute">Choisis d'abord le bon profil en haut (Jo ou Lori), puis active les rappels sur ce cell.</p><button class="btn" data-act="pushOn" ${PU.busy ? 'disabled' : ''}>Activer les rappels de ${esc(p.name)} sur ce cell</button>`;
  const time = (key, val, label) => `<input type="time" data-rem="${key}" value="${esc(val)}" aria-label="${esc(label)}">`;
  const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  return `${top}${PU.err ? `<p class="note" style="color:#8A0F0F">${esc(PU.err)}</p>` : ''}
    <label class="check"><input type="checkbox" data-rem="meals" ${r.meals ? 'checked' : ''}>Entrer mes repas (si rien d'entré)</label>
    <div class="three">${time('mealT.dej', r.mealT.dej, 'Heure du rappel du déjeuner')}${time('mealT.din', r.mealT.din, 'Heure du rappel du dîner')}${time('mealT.sou', r.mealT.sou, 'Heure du rappel du souper')}</div>
    <label class="check"><input type="checkbox" data-rem="water" ${r.water ? 'checked' : ''}>Boire de l'eau (tant que j'ai pas mes 8 verres)</label>
    <div class="three">${r.waterT.map((t, i) => time('waterT.' + i, t, 'Heure du rappel d\'eau ' + (i + 1))).join('')}</div>
    <label class="check"><input type="checkbox" data-rem="habits" ${r.habits ? 'checked' : ''}>Cocher mes habitudes (s'il en reste)</label>
    <div class="three">${time('habitsT', r.habitsT, 'Heure du rappel des habitudes')}</div>
    <label class="check"><input type="checkbox" data-rem="weigh" ${r.weigh ? 'checked' : ''}>Pesée de la semaine</label>
    <div class="acts"><select data-rem="weighD" aria-label="Jour de la pesée">${days.map((d, i) => `<option value="${i}" ${+r.weighD === i ? 'selected' : ''}>${d}</option>`).join('')}</select>${time('weighT', r.weighT, 'Heure du rappel de pesée')}</div>
    <p class="note">Les rappels peuvent arriver de 10 à 20 minutes après l'heure choisie.</p>`;
}
function pushCard() { return `<section class="card" id="p-card"><h2>Rappels de ${esc(P().name)}</h2>${pushCardInner()}</section>`; }
function refreshPushCard() { const c = $('#p-card'); if (c) c.innerHTML = `<h2>Rappels de ${esc(P().name)}</h2>${pushCardInner()}`; }

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-rem]');
  if (!el) return;
  const p = P(), r = remOf(p), [k, sub] = el.dataset.rem.split('.');
  const v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'time' && !/^\d\d:\d\d$/.test(v)) return;
  if (sub === undefined) r[k] = k === 'weighD' ? +v : v;
  else if (Array.isArray(r[k])) r[k][+sub] = v;
  else r[k][sub] = v;
  p.rem = r;
  save();
});

async function pushOn() {
  if (!PU.ok || !SY.user || !CFG.vapid) return;
  PU.busy = true; PU.err = ''; refreshPushCard();
  try {
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('Les notifications sont bloquées pour cette app. Autorise-les dans les paramètres d\'Android (Applications → cette app → Notifications).');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(CFG.vapid) });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Toronto';
    const { error } = await SY.client.from('push_subs').upsert({ endpoint: sub.endpoint, user_id: SY.user.id, cle: S.who, sub: sub.toJSON(), tz, updated_at: new Date().toISOString() }, { onConflict: 'endpoint' });
    if (error) throw error;
    PU.sub = sub; PU.cle = S.who;
    localStorage.setItem('ref-device', JSON.stringify({ cle: S.who }));
  } catch (e) { PU.err = e.message || 'Impossible d\'activer les rappels.'; }
  PU.busy = false; refreshPushCard();
}
async function pushOff() {
  PU.err = '';
  try {
    if (PU.sub) {
      if (SY.user) await SY.client.from('push_subs').delete().eq('endpoint', PU.sub.endpoint);
      await PU.sub.unsubscribe();
    }
    PU.sub = null; PU.cle = null; localStorage.removeItem('ref-device');
  } catch (e) { PU.err = e.message || 'Impossible de désactiver.'; }
  refreshPushCard();
}
ACT.pushOn = () => { pushOn(); return false; };
ACT.pushOff = () => { pushOff(); return false; };
ACT.pushTest = () => {
  navigator.serviceWorker.ready.then((reg) => reg.showNotification('Remise en forme', { body: 'Les notifications marchent sur ce cell.', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'test' }))
    .catch((e) => { PU.err = e.message; refreshPushCard(); });
  return false;
};

if (PU.ok) navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((sub) => { PU.sub = sub; refreshPushCard(); }).catch(() => {});
