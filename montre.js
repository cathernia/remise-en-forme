'use strict';
/* Montre Garmin : une mini-app sur la montre envoie les pas pis les calories à Supabase (table « montre »),
   identifiée par un code propre à chaque personne (table « montre_jetons »). Ici, on crée ce code
   pis on recopie les chiffres reçus dans la journée correspondante. Le sommeil reste entré à la main. */

const MO = { codes: null, rows: [], err: '', busy: false };
const MO_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function moNewCode() {
  const r = new Uint32Array(12); crypto.getRandomValues(r);
  const s = Array.from(r, (x) => MO_ABC[x % MO_ABC.length]).join('');
  return s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8);
}
const moOk = () => typeof SY !== 'undefined' && SY.on && !!SY.user;
const moRow = (k, d) => MO.rows.find((r) => r.cle === k && r.jour === d) || null;
const moLast = (k) => MO.rows.filter((r) => r.cle === k).sort((a, b) => b.maj.localeCompare(a.maj))[0] || null;
const moHour = (iso) => new Date(iso).toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' });

// Calories actives estimées : le total de la montre moins le métabolisme de base écoulé depuis minuit.
function moActive(p, row) {
  if (!p.bilan || typeof bilanCalc !== 'function') return null;
  const bmr = bilanCalc(p.bilan).bmr;
  return Math.max(0, Math.round((row.cal - bmr * (row.minute / 1440)) / 10) * 10);
}

// Recopie les chiffres reçus dans les journées. Appelé à chaque synchro.
async function montrePull() {
  if (!moOk()) return;
  try {
    const { data, error } = await SY.client.from('montre').select('cle,jour,pas,cal,minute,maj').gte('jour', addDays(today(), -3));
    if (error) throw error;
    MO.rows = data || [];
    let changed = false;
    MO.rows.forEach((r) => {
      const p = S.profiles[r.cle]; if (!p) return;
      const cur = getDay(p, r.jour).watch || {};
      if (cur.auto === r.maj) return;
      const act = moActive(p, r), w = { ...cur, steps: r.pas, auto: r.maj };
      if (act !== null) w.cal = act;
      ensureDay(p, r.jour).watch = w; changed = true;
    });
    if (changed) { save(); if (!$('#dlg').open && !ui.set) render(); }
  } catch (e) { /* tables pas encore créées, ou hors ligne : on réessaiera à la prochaine synchro */ }
}

async function moLoadCodes() {
  if (!moOk()) return;
  try {
    const { data, error } = await SY.client.from('montre_jetons').select('jeton,cle');
    if (error) throw error;
    MO.codes = {}; (data || []).forEach((r) => { MO.codes[r.cle] = r.jeton; }); MO.err = '';
  } catch (e) { MO.codes = null; MO.err = 'Les tables de la montre sont pas encore créées dans Supabase, ou le réseau est coupé.'; }
  if (ui.set && ui.sec === 'montre') render();
}

function montreSub(p) {
  const l = moLast(S.who);
  return l ? 'Reçu à ' + moHour(l.maj) + ' · ' + nf(l.pas) + ' pas' : 'Envoi automatique des pas pis des calories';
}

function montrePage() {
  const p = P(), k = S.who;
  if (!moOk()) return `<section class="card"><b>La montre a besoin de la synchro</b><span class="mute">Connecte-toi à la synchro pour relier ta montre.</span><button class="btn" data-act="sec" data-arg="sync">Ouvrir la synchro</button></section>`;
  const code = MO.codes && MO.codes[k], l = moLast(k);
  const etat = l ? `<p class="mute">Dernière réception : ${fromIso(l.jour).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' })} à ${moHour(l.maj)} · <b>${nf(l.pas)} pas</b>, ${nf(l.cal)} cal au total.</p>` : `<p class="mute">Rien reçu de la montre encore.</p>`;
  return `<section class="card"><h2>Code de la montre de ${esc(p.name)}</h2>
      <p class="mute">La mini-app de la montre s'identifie avec ce code. Il se met dans le fichier Config.mc avant de l'installer.</p>
      ${MO.err ? `<p class="note" style="color:#8A0F0F">${esc(MO.err)}</p>` : MO.codes === null ? `<p class="mute">Chargement…</p>` : code ? `<div class="mocode" aria-label="Code de la montre">${esc(code)}</div>
        <div class="acts"><button class="btn soft" data-act="moCopy">Copier</button><button class="btn soft" data-act="moNew">Changer de code</button></div>
        <p class="note">Garde ce code pour toi : quelqu'un qui l'aurait pourrait envoyer de faux chiffres dans ton profil. « Changer de code » annule l'ancien; il faudra alors réinstaller la mini-app avec le nouveau.</p>`
      : `<button class="btn" data-act="moNew">Créer mon code</button>`}</section>
    <section class="card"><h2>Réception</h2>${etat}
      <button class="btn soft" data-act="moRefresh">Vérifier maintenant</button>
      <p class="note">La montre envoie ses chiffres aux 5 minutes environ, par le Bluetooth du cell. Garmin Connect doit rouler sur le cell.</p></section>
    <section class="card"><h2>Calories actives</h2>
      <p class="mute">${p.bilan ? 'La montre donne seulement le total de la journée. L\'app estime tes calories actives en enlevant ton métabolisme de base, calculé avec ton bilan. Le chiffre peut différer un peu de celui de Garmin Connect.' : 'La montre donne seulement le total de la journée. Fais ton bilan (Réglages, Mon bilan et mon plan) pour que l\'app puisse estimer tes calories actives; en attendant, seuls les pas arrivent tout seuls.'}</p>
      <label class="check switch"><span>Ajouter mes calories actives à mon budget du jour</span><input type="checkbox" data-p="burnAdd" ${p.noBurn ? '' : 'checked'}></label>
      <p class="note">Si ton objectif de calories a été calculé avec ton niveau d'activité, ces calories-là sont déjà comptées dedans : les ajouter encore te ferait manger plus que prévu. Dans ce cas-là, éteins l'interrupteur.</p></section>
    <section class="card"><h2>Sommeil</h2><p class="mute">Garmin donne pas accès au sommeil aux mini-apps. Il reste à entrer à la main, sur l'accueil.</p></section>`;
}

ACT.moNew = () => {
  if (MO.busy || !moOk()) return false;
  const k = S.who, had = MO.codes && MO.codes[k];
  const go = async () => {
    MO.busy = true;
    try {
      const code = moNewCode();
      const del = await SY.client.from('montre_jetons').delete().eq('cle', k); if (del.error) throw del.error;
      const ins = await SY.client.from('montre_jetons').insert({ jeton: code, cle: k }); if (ins.error) throw ins.error;
      MO.codes = { ...(MO.codes || {}), [k]: code }; MO.err = '';
    } catch (e) { MO.err = 'Le code a pas pu être créé. Vérifie que les tables de la montre existent dans Supabase.'; }
    MO.busy = false; if (ui.set && ui.sec === 'montre') render();
  };
  if (had) ask('Changer de code ?', [], () => { go(); }, { ok: 'Changer', danger: true, note: 'L\'ancien code arrêtera de marcher. Il faudra remettre le nouveau dans Config.mc pis réinstaller la mini-app sur la montre.' });
  else go();
  return false;
};
ACT.moCopy = (a) => {
  const code = MO.codes && MO.codes[S.who]; if (!code) return false;
  if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
  return false;
};
ACT.moRefresh = () => { montrePull().then(() => { if (ui.set && ui.sec === 'montre') render(); }); moLoadCodes(); return false; };
