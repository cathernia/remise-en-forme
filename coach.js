'use strict';
/* Le coach : un petit clavardage pour des idées de repas, de défis pis des coups de pouce.
   Il passe par la même fonction Supabase que l'estimation (IA de Google, palier gratuit).
   La conversation reste sur ce cell, une par personne; elle est pas synchronisée. */

const CO = { busy: false, err: '', draft: '' };
const coKey = () => 'ref-coach-' + S.who;
function coLoad() { try { const m = JSON.parse(localStorage.getItem(coKey())); return Array.isArray(m) ? m : []; } catch (e) { return []; } }
function coSave(m) { try { localStorage.setItem(coKey(), JSON.stringify(m.slice(-30))); } catch (e) { /* stockage plein : la conversation reste juste à l'écran */ } }

const CO_IDEAS = [
  ['Idée de souper', 'Donne-moi des idées de souper qui entrent dans mes calories restantes.'],
  ['Collation légère', 'Suggère-moi une collation légère qui cale bien.'],
  ['Défi à deux', 'Propose-nous 3 idées de défi à faire à deux.'],
  ['Comment va ma semaine?', 'Regarde mes données : comment va ma semaine, pis c\'est quoi la prochaine petite chose à améliorer?']
];

// Ce qu'on donne au coach pour qu'il réponde pour vrai à la personne : juste le nécessaire.
function coachCtx() {
  const p = P(), t = today(), day = getDay(p, t), eat = eaten(day), budget = p.goalCal + burnOf(p, day);
  const w = sortedW(p), cur = w.length ? w[w.length - 1].w : null, lo = lost(p), c = p.calc || {};
  const L = ['Prénom : ' + p.name, 'Heure : ' + new Date().toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' }) + ', ' + fromIso(t).toLocaleDateString('fr-CA', { weekday: 'long' })];
  if (c.sex) L.push('Sexe : ' + (c.sex === 'h' ? 'homme' : 'femme') + (c.age ? ', ' + c.age + ' ans' : ''));
  L.push('Objectif : ' + p.goalCal + ' cal par jour. Mangé aujourd\'hui : ' + eat + ' cal. Restant : ' + (budget - eat) + ' cal.');
  MEALS.forEach(([k, label]) => { const it = day.meals[k]; if (it.length) L.push(label + ' : ' + it.map((x) => x.name + ' (' + x.cal + ' cal)').join(', ')); });
  const mg = macroGoals(p), mt = macrosOf(day);
  L.push('Macros du jour (mangé sur cible) : protéines ' + Math.round(mt.pr) + ' sur ' + mg.pr + ' g, glucides ' + Math.round(mt.gl) + ' sur ' + mg.gl + ' g, lipides ' + Math.round(mt.li) + ' sur ' + mg.li + ' g' + (mt.miss ? ' (' + mt.miss + ' aliments sans détail, donc total sous-estimé)' : ''));
  L.push('Eau : ' + vf(day.water) + ' verres de 250 ml sur ' + waterGoal(p) + (p.gourde ? ' (boit à une gourde de ' + p.gourde + ' ml)' : ''));
  if (cur !== null) L.push('Poids : ' + wf(cur) + ' lb' + (p.targetW ? ', objectif ' + wf(p.targetW) + ' lb' : '') + (lo !== null ? ', ' + signed(lo) + ' lb depuis le départ' : ''));
  p.habits.forEach((h) => {
    if (isLimit(h)) L.push('Habitude à limiter : ' + h.name + ' (max ' + (h.max ?? 1) + ' par jour, aujourd\'hui ' + countOf(p, h, t) + ')');
    else L.push('Habitude : ' + h.name + ' (' + weekScore(p, h, t) + ' fois cette semaine, visé ' + (h.perWeek || 7) + ')');
  });
  const g = p.gouts || {};
  if (g.allergies) L.push('ALLERGIES OU INTOLÉRANCES, à respecter absolument : ' + g.allergies + '. Ne propose jamais ces aliments, ni un plat ou un produit qui en contient d\'habitude. Dans le doute, choisis autre chose.');
  if (g.regime) L.push('Façon de manger : ' + g.regime);
  if (g.aimePas) L.push('Aime pas (à éviter dans les suggestions) : ' + g.aimePas);
  if (g.aime) L.push('Aime : ' + g.aime);
  const ds = typeof duoState === 'function' ? duoState() : null, other = S.profiles[S.who === 'jo' ? 'lori' : 'jo'].name;
  L.push('Partenaire : ' + other);
  if (ds && !ds.over) L.push('Défi à deux en cours : ' + ds.d.name + ' (' + ds.total + ' sur ' + ds.d.target + ')');
  return L.join('\n').slice(0, 2800);
}

function viewCoach() {
  const msgs = coLoad(), ok = typeof iaOk === 'function' && iaOk(), p = P();
  const bubbles = msgs.map((m) => `<div class="msg ${m.role === 'user' ? 'me' : 'co'}">${esc(m.text)}</div>`).join('');
  return head('Coach', 'Des idées pis des coups de pouce') + (ok ? `
    ${msgs.length ? `<div class="chat">${bubbles}${CO.busy ? '<div class="msg co wait">Le coach réfléchit…</div>' : ''}</div>` : `<section class="card"><b>Salut ${esc(p.name)}!</b><span class="mute">Pose-moi une question, ou pars d'une des idées ci-dessous. Je vois tes repas d'aujourd'hui, tes calories restantes pis tes habitudes.</span></section>${CO.busy ? '<div class="chat"><div class="msg co wait">Le coach réfléchit…</div></div>' : ''}`}
    ${CO.err ? `<p class="coerr" role="alert">${esc(CO.err)}</p>` : ''}
    <div class="ideas">${CO_IDEAS.map(([l], i) => `<button data-act="coIdea" data-arg="${i}" ${CO.busy ? 'disabled' : ''}>${l}</button>`).join('')}</div>
    <div class="cobar"><textarea id="co-in" rows="2" maxlength="600" placeholder="Écris ta question…" aria-label="Ta question au coach">${esc(CO.draft)}</textarea>
      <button class="icon blue" data-act="coSend" aria-label="Envoyer" ${CO.busy ? 'disabled' : ''}>${svg('arrow', 20)}</button></div>
    <p class="mute" style="font-size:12px">${(p.gouts || {}).allergies ? 'Le coach évite : ' + esc(p.gouts.allergies) + '. Vérifie quand même les ingrédients. ' : ''}<button data-act="sec" data-arg="gouts" style="text-decoration:underline;color:inherit">Mes goûts et allergies</button></p>
    <p class="mute" style="font-size:12px">Réponses d'une IA de Google, à partir de tes données du jour : des idées, pas un avis médical.${msgs.length ? ' <button data-act="coClear" style="text-decoration:underline;color:inherit">Effacer la conversation</button>' : ''}</p>`
    : `<section class="card"><b>Le coach a besoin de la synchro</b><span class="mute">Connecte-toi à la synchro dans les réglages pour parler au coach.</span>
      <button class="btn" data-act="sec" data-arg="sync">Ouvrir la synchro</button></section>`);
}

async function coachAsk(text) {
  text = String(text || '').trim();
  if (!text || CO.busy) return;
  const who = S.who, msgs = coLoad(); msgs.push({ role: 'user', text }); coSave(msgs);
  CO.busy = true; CO.err = ''; CO.draft = ''; coDraw(true);
  try {
    if (SY.client.auth && SY.client.auth.getSession) await within(SY.client.auth.getSession(), 10000, 'Ta connexion à la synchro répond pas. Ferme l\'app au complet pis rouvre-la.');
    const body = { coach: true, ctx: coachCtx(), messages: msgs.slice(-12) };
    const { data, error } = await within(SY.client.functions.invoke(CFG.fn || 'estimer', { body }), 60000, 'Le coach a pas répondu après une minute. Réessaie.');
    if (error) {
      let m = ''; try { m = (await error.context.json()).erreur || ''; } catch (e) { /* pas de détail lisible */ }
      throw new Error(m || (navigator.onLine === false ? 'Pas de connexion. Réessaie quand le réseau sera revenu.' : 'Le coach a pas pu répondre. Réessaie.'));
    }
    if (!data || !data.reply) throw new Error('Le coach est pas encore installé dans Supabase, ou sa réponse est illisible.');
    if (S.who === who) { const now = coLoad(); now.push({ role: 'coach', text: String(data.reply) }); coSave(now); }
  } catch (e) { CO.err = e.message; CO.draft = text; const now = coLoad(); if (S.who === who && now.length && now[now.length - 1].role === 'user') { now.pop(); coSave(now); } }
  CO.busy = false; coDraw(true);
}
function coDraw(down) {
  if (ui.tab !== 'coach' || ui.set || $('#dlg').open) return;
  render();
  if (down) window.scrollTo(0, document.body.scrollHeight);
}

ACT.coSend = () => { const el = $('#co-in'); coachAsk(el ? el.value : ''); return false; };
ACT.coIdea = (a) => { coachAsk(CO_IDEAS[+a.arg][1]); return false; };
ACT.coClear = () => { localStorage.removeItem(coKey()); CO.err = ''; CO.draft = ''; coDraw(); return false; };
document.addEventListener('input', (e) => { if (e.target.id === 'co-in') CO.draft = e.target.value; });
document.addEventListener('keydown', (e) => { if (e.target.id === 'co-in' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); coachAsk(e.target.value); } });

ICON.chat = '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>';
VIEWS.coach = viewCoach;
TABS.splice(3, 0, ['coach', 'Coach', 'chat']);
render();
