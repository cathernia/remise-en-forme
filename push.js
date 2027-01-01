'use strict';
/* Étape 3 : rappels par notification. Les réglages (quoi, à quelle heure) vivent dans le profil (app.js), donc ils sont synchronisés.
   L'abonnement aux notifications, lui, est propre à chaque cell : il est rangé dans la table « push_subs ». */

const PU = { ok: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, sub: null, cle: null, err: '', busy: false };
try { PU.cle = (JSON.parse(localStorage.getItem('ref-device')) || {}).cle || null; } catch (e) { /* pas encore choisi */ }

const b64ToU8 = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

function pushCardInner() {
  const p = P(), other = S.profiles[PU.cle] ? S.profiles[PU.cle].name : '';
  let top;
  if (!CFG.vapid) top = `<p class="mute">Les rappels sont pas encore configurés.</p>`;
  else if (!PU.ok) top = `<p class="mute">Ce navigateur supporte pas les notifications. Ouvre l'app à partir de Chrome pis ajoute-la à l'écran d'accueil.</p>`;
  else if (!SY.user) top = `<p class="mute">Connecte d'abord la synchro (section Synchronisation), les rappels en ont besoin.</p>`;
  else if (PU.sub && PU.cle === S.who) top = `<p class="mute">Ce cell reçoit les rappels de ${esc(p.name)}.</p>
    <div class="acts"><button class="btn soft" data-act="pushTest">Tester l'affichage</button><button class="btn soft" data-act="pushOff">Désactiver ici</button></div>`;
  else if (PU.sub) top = `<p class="mute">Ce cell reçoit présentement les rappels de ${esc(other)}.</p><button class="btn soft" data-act="pushOn">Recevoir ceux de ${esc(p.name)} à la place</button>`;
  else top = `<p class="mute">Ce cell reçoit aucun rappel pour l'instant. Vérifie que t'es dans le bon profil (${esc(p.name)}) avant d'activer.</p><button class="btn" data-act="pushOn" ${PU.busy ? 'disabled' : ''}>Activer les rappels de ${esc(p.name)} sur ce cell</button>`;
  return `${top}${PU.err ? `<p class="note" style="color:#8A0F0F">${esc(PU.err)}</p>` : ''}<p class="note">Les rappels sont vérifiés aux 5 minutes : ils peuvent arriver quelques minutes après l'heure choisie.</p>`;
}
function pushCard() { return `<section class="card" id="p-card"><h2>Sur ce cell</h2>${pushCardInner()}</section>`; }
function refreshPushCard() { const c = $('#p-card'); if (c) c.innerHTML = `<h2>Sur ce cell</h2>${pushCardInner()}`; else if (ui.set && !ui.sec && !$('#dlg').open) render(); }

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
