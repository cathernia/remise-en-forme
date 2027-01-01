'use strict';
/* Étape 2 : synchro entre les appareils. Une rangée par profil (jo, lori) dans la table « profils ».
   Fusion : par journée, la plus récente gagne; pour le reste du profil (nom, objectifs, habitudes,
   favoris, pesées), le côté modifié le plus récemment gagne. À égalité, la version en ligne reste. */

const CFG = window.REF_CONFIG || {};
const SY = { ready: !!(CFG.url && CFG.key), on: false, client: null, user: null, last: null, err: '', busy: false, timer: null };

function mergeProfile(loc, rem) {
  const base = (loc.t || 0) > (rem.t || 0) ? loc : rem;
  const out = { t: base.t || 0, days: {} };
  REST.forEach((k) => { out[k] = base[k]; });
  const ld = loc.days || {}, rd = rem.days || {};
  new Set([...Object.keys(ld), ...Object.keys(rd)]).forEach((d) => {
    const x = ld[d], y = rd[d];
    out.days[d] = !y ? x : !x ? y : ((x.t || 0) > (y.t || 0) ? x : y);
  });
  return out;
}

async function syncNow() {
  if (!SY.on || !SY.user || SY.busy) return;
  SY.busy = true;
  try {
    const { data, error } = await SY.client.from('profils').select('cle,data');
    if (error) throw error;
    const rows = Object.fromEntries(data.map((r) => [r.cle, r.data]));
    const up = []; let changed = false;
    for (const k of ['jo', 'lori']) {
      const loc = S.profiles[k], rem = rows[k];
      const m = rem ? mergeProfile(loc, rem) : loc;
      if (!rem || stable(m) !== stable(rem)) up.push({ user_id: SY.user.id, cle: k, data: m, updated_at: new Date().toISOString() });
      if (stable(m) !== stable(loc)) { S.profiles[k] = m; changed = true; }
    }
    if (changed) saveLocal();
    if (up.length) { const { error: e2 } = await SY.client.from('profils').upsert(up, { onConflict: 'user_id,cle' }); if (e2) throw e2; }
    if (typeof montrePull === 'function') await montrePull();
    SY.last = new Date(); SY.err = '';
    if (changed && !$('#dlg').open && !ui.set) render();
  } catch (e) {
    SY.err = navigator.onLine === false ? 'Hors ligne — la synchro reprendra au retour du réseau.' : (e.message || 'Erreur de synchro');
  }
  SY.busy = false;
  refreshSyncCard();
}
function syncSoon() { if (!SY.on || !SY.user) return; clearTimeout(SY.timer); SY.timer = setTimeout(syncNow, 1200); }

function syncCardInner() {
  if (!SY.ready) return `<p class="mute">Pas encore configurée : les données restent sur cet appareil.</p>`;
  if (!SY.on) return `<p class="mute">Impossible de joindre le service de synchro (hors ligne?). Les données restent sur cet appareil pour l'instant.</p>`;
  if (!SY.user) return `<p class="mute">Connecte-toi avec le compte du foyer pour partager les données entre vos cells.</p>
    <label>Courriel<input type="text" inputmode="email" id="y-email" value="${esc(SY.email || '')}" autocomplete="username" autocapitalize="off"></label>
    <label>Mot de passe<input type="password" id="y-pass" autocomplete="current-password" style="height:48px;border-radius:12px;border:2px solid var(--line);padding:0 12px;font-size:16px;width:100%"></label>
    ${SY.err ? `<p class="note" style="color:#8A0F0F">${esc(SY.err)}</p>` : ''}
    <button class="btn" data-act="login">Se connecter</button>`;
  return `<p class="mute">Connecté : ${esc(SY.user.email || '')}</p>
    <p class="mute">${SY.err ? esc(SY.err) : SY.last ? 'Dernière synchro à ' + SY.last.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }) : 'Synchro en cours…'}</p>
    <div class="acts"><button class="btn soft" data-act="syncNow">Synchroniser</button><button class="btn soft" data-act="logout">Se déconnecter</button></div>`;
}
function syncCard() { return `<section class="card" id="y-card"><h2>Synchronisation</h2>${syncCardInner()}</section>`; }
function refreshSyncCard() {
  const c = $('#y-card');
  if (c && !(document.activeElement && c.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) c.innerHTML = `<h2>Synchronisation</h2>${syncCardInner()}`;
}
function syncBanner() {
  return SY.on && !SY.user ? `<button class="card" data-act="sec" data-arg="sync" style="flex-direction:row;justify-content:space-between;align-items:center;text-align:left;width:100%;border:2px dashed #8A90A8">
    <span>Synchro pas connectée sur ce cell</span><b style="color:#2B3FE0">Se connecter</b></button>` : '';
}

ACT.login = () => {
  const email = $('#y-email').value.trim(), password = $('#y-pass').value;
  if (!email || !password) return false;
  SY.email = email;
  SY.client.auth.signInWithPassword({ email, password }).then(({ data, error }) => {
    if (error) { SY.err = 'Connexion refusée : vérifie le courriel pis le mot de passe.'; SY.user = null; }
    else { SY.err = ''; SY.user = data.user; syncNow(); }
    if ($('#y-card')) $('#y-card').innerHTML = `<h2>Synchronisation</h2>${syncCardInner()}`;
  });
  return false;
};
ACT.logout = () => { SY.client.auth.signOut().then(() => { SY.user = null; SY.last = null; refreshSyncCard(); }); return false; };
ACT.syncNow = () => { syncNow(); return false; };

(async function syncInit() {
  if (!SY.ready || !window.supabase) return;
  try {
    SY.client = window.supabase.createClient(CFG.url, CFG.key);
    SY.on = true;
    const { data } = await SY.client.auth.getSession();
    SY.user = data.session ? data.session.user : null;
  } catch (e) { SY.on = false; return; }
  if (!$('#dlg').open && !ui.set) render(); else refreshSyncCard();
  syncNow();
  setInterval(() => { if (!document.hidden) syncNow(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
  window.addEventListener('online', syncNow);
})();
