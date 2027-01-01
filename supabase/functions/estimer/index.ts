// Fonction de l'app : estimation des calories d'un repas (photo ou description) pis coach (Gemini, palier gratuit).
// Secret requis dans Supabase : GEMINI_API_KEY.
const URL_SB = 'https://ofxlalitkdbkwoyspzbk.supabase.co';
const CLE_PUB = 'sb_publishable_shk0WlA6XebTPGESEkJQ5A_YWUdOY-c';
const MODELES = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const CONSIGNE = [
  'Tu estimes les calories d\'un repas pour une app de suivi alimentaire au Québec.',
  'Liste chaque aliment ou boisson avec une portion estimée et ses calories (kcal).',
  'Réponds seulement en JSON :',
  '{"items":[{"name":"...","portion":"...","cal":123,"prot":10,"gluc":20,"lip":5}],"note":"..."}',
  'prot, gluc, lip : protéines, glucides pis lipides de la portion, en grammes (nombres).',
  'name : court, en français d\'ici. portion : en mots simples (1 tasse, 2 tranches).',
  'cal : un entier. Compte le gras de cuisson, les sauces pis les vinaigrettes probables.',
  'Au plus 8 aliments. Regroupe ce qui va ensemble (un sandwich = un aliment).',
  'note : une phrase courte sur la plus grosse incertitude.',
  'Si ce n\'est pas de la nourriture : items vide, pis note explique pourquoi.',
].join('\n');

const COACH = [
  'Tu es le coach d\'une app de remise en forme utilisée par un couple au Québec.',
  'Tu tutoies, en français québécois familier mais clair. Ton encourageant, franc, jamais moralisateur.',
  'Réponses courtes : 120 mots au plus, sauf si on te demande une liste ou une recette.',
  'Texte simple seulement : pas de markdown, pas d\'astérisques. Pour une liste, une ligne par élément qui commence par un tiret.',
  'Sers-toi des données fournies (calories restantes, macros, repas du jour, habitudes, poids, défi à deux).',
  'Pour une idée de repas, tiens compte des protéines, glucides pis lipides qui restent à aller chercher.',
  'Pour une idée de repas : 2 ou 3 options concrètes, avec les calories approximatives de chacune,',
  'qui entrent dans les calories restantes. Des aliments faciles à trouver à l\'épicerie au Québec.',
  'Pour une idée de défi : réaliste, mesurable, d\'une durée de 1 à 4 semaines, faisable à deux.',
  'Vise des petits changements graduels. Jamais de régime extrême, de jeûne prolongé ni de suppléments.',
  'Ne propose jamais de manger sous 1500 cal par jour pour un homme ou 1200 pour une femme.',
  'Tu n\'es pas un professionnel de la santé : pour une douleur, un malaise, un médicament ou une maladie,',
  'dis-le simplement pis suggère d\'en parler à un médecin, un pharmacien ou une nutritionniste.',
  'Si la question n\'a aucun rapport avec l\'alimentation, l\'activité, les habitudes ou la motivation,',
  'ramène gentiment la conversation là-dessus.',
].join('\n');

function rep(corps, statut = 200) {
  const headers = { ...CORS, 'Content-Type': 'application/json' };
  return new Response(JSON.stringify(corps), { status: statut, headers });
}

// Un macro en grammes, gardé seulement si l'IA a donné un nombre plausible.
function gramme(cle, v) {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !isFinite(n) || n < 0 ? {} : { [cle]: Math.min(500, Math.round(n * 10) / 10) };
}

function nettoyer(texte) {
  const brut = String(texte || '');
  const data = JSON.parse(brut.slice(brut.indexOf('{'), brut.lastIndexOf('}') + 1));
  const items = (Array.isArray(data.items) ? data.items : []).slice(0, 10).map((x) => ({
    name: String(x.name || '').trim().slice(0, 60),
    portion: String(x.portion || '').trim().slice(0, 40),
    cal: Math.max(0, Math.min(3000, Math.round(Number(x.cal) || 0))),
    ...gramme('pr', x.prot), ...gramme('gl', x.gluc), ...gramme('li', x.lip),
  })).filter((x) => x.name);
  return { items, note: String(data.note || '').trim().slice(0, 200) };
}

// Un appel réseau qui abandonne après un délai, au lieu de rester pris.
function appel(adresse, options, ms) {
  const o = { ...options, signal: AbortSignal.timeout(ms) };
  return fetch(adresse, o).catch((e) => {
    console.log('appel raté', adresse.slice(0, 60), String(e));
    return null;
  });
}

// Essaie chaque modèle jusqu'à ce qu'un réponde. « lire » transforme le texte reçu en réponse.
async function demander(cle, demande, debut, lire) {
  let dernier = '';
  for (const modele of MODELES) {
    if (Date.now() - debut > 40000) { dernier = 'trop long'; break; }
    const adresse = 'https://generativelanguage.googleapis.com/v1beta/models/' + modele + ':generateContent';
    const entG = { 'x-goog-api-key': cle, 'Content-Type': 'application/json' };
    const r = await appel(adresse, { method: 'POST', headers: entG, body: demande }, 20000);
    console.log(modele, r ? r.status : 'aucune réponse');
    if (!r) { dernier = 'Google répond pas'; continue; }
    if (!r.ok) {
      dernier = String(r.status);
      const detail = await r.text().catch(() => '');
      if (r.status !== 429 && /API key|API_KEY/i.test(detail)) {
        return { erreur: 'La clé Gemini est refusée par Google. Vérifie-la dans Supabase.' };
      }
      continue;
    }
    try {
      const j = await r.json();
      const c = j.candidates && j.candidates[0];
      const morceaux = c && c.content && c.content.parts;
      const sortie = (morceaux || []).map((p) => p.text || '').join('');
      return { ...lire(sortie), modele };
    } catch (_e) { dernier = 'réponse illisible'; }
  }
  if (dernier === '429') return { erreur: 'La limite gratuite de Google est atteinte. Réessaie plus tard.' };
  return { erreur: 'Ça a pas marché (' + dernier + '). Réessaie dans une minute.' };
}

// Le coach : une conversation, avec les données du jour comme contexte.
function lireCoach(texte) {
  const reply = String(texte || '').replace(/\*\*/g, '').trim().slice(0, 3000);
  if (!reply) throw new Error('vide');
  return { reply };
}
function demandeCoach(corps) {
  const liste = Array.isArray(corps.messages) ? corps.messages.slice(-12) : [];
  const contents = liste.map((m) => ({
    role: m && m.role === 'coach' ? 'model' : 'user',
    parts: [{ text: String((m && m.text) || '').slice(0, 1500) }],
  })).filter((m) => m.parts[0].text.trim());
  while (contents.length && contents[0].role !== 'user') contents.shift();
  if (!contents.length || contents[contents.length - 1].role !== 'user') return null;
  const ctx = String(corps.ctx || '').slice(0, 3000);
  const systeme = COACH + (ctx ? '\n\nDonnées de la personne :\n' + ctx : '');
  const config = { temperature: 0.7, maxOutputTokens: 1200 };
  return JSON.stringify({ system_instruction: { parts: [{ text: systeme }] }, contents, generationConfig: config });
}

async function traiter(req) {
  const debut = Date.now();
  console.log('demande', req.method);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return rep({ erreur: 'Méthode non permise.' }, 405);

  // Seul un utilisateur connecté à l'app peut s'en servir.
  const entetes = { Authorization: req.headers.get('Authorization') || '', apikey: CLE_PUB };
  const u = await appel(URL_SB + '/auth/v1/user', { headers: entetes }, 8000);
  console.log('connexion', u ? u.status : 'aucune réponse');
  if (!u) return rep({ erreur: 'La vérification de ta connexion a pas répondu (code C).' }, 502);
  if (!u.ok) return rep({ erreur: 'Connecte-toi à la synchro pour utiliser l\'estimation.' }, 401);

  const cle = Deno.env.get('GEMINI_API_KEY');
  if (!cle) return rep({ erreur: 'La clé Gemini est pas configurée dans Supabase.' }, 500);

  let corps;
  try { corps = await req.json(); } catch (_e) { return rep({ erreur: 'Demande illisible.' }, 400); }
  console.log('demande lue', corps.coach ? 'coach' : 'estimation');
  if (corps.coach) {
    const dc = demandeCoach(corps);
    if (!dc) return rep({ erreur: 'Écris une question au coach.' }, 400);
    const rc = await demander(cle, dc, debut, lireCoach);
    return rc.erreur ? rep({ erreur: rc.erreur }, 502) : rep(rc);
  }
  const image = typeof corps.image === 'string' ? corps.image : '';
  const texte = String(corps.text || '').trim().slice(0, 500);
  if (!image && !texte) return rep({ erreur: 'Envoie une photo ou une description.' }, 400);
  if (image.length > 2500000) return rep({ erreur: 'Photo trop lourde.' }, 413);

  const parts = [];
  const mime = corps.mime === 'image/png' ? 'image/png' : 'image/jpeg';
  if (image) parts.push({ inline_data: { mime_type: mime, data: image } });
  parts.push({ text: CONSIGNE + (texte ? '\n\nDescription donnée : ' + texte : '') });
  const config = { responseMimeType: 'application/json', temperature: 0.2 };
  const demande = JSON.stringify({ contents: [{ parts }], generationConfig: config });

  const r = await demander(cle, demande, debut, nettoyer);
  return r.erreur ? rep({ erreur: r.erreur }, 502) : rep(r);
}

Deno.serve(traiter);
