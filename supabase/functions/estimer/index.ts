// Fonction « estimer » : photo ou description d'un repas -> aliments et calories (Gemini, palier gratuit).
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
  'Réponds seulement en JSON : {"items":[{"name":"...","portion":"...","cal":123}],"note":"..."}',
  'name : court, en français d\'ici. portion : en mots simples (1 tasse, 2 tranches).',
  'cal : un entier. Compte le gras de cuisson, les sauces pis les vinaigrettes probables.',
  'Au plus 8 aliments. Regroupe ce qui va ensemble (un sandwich = un aliment).',
  'note : une phrase courte sur la plus grosse incertitude.',
  'Si ce n\'est pas de la nourriture : items vide, pis note explique pourquoi.',
].join('\n');

function rep(corps, statut = 200) {
  const headers = { ...CORS, 'Content-Type': 'application/json' };
  return new Response(JSON.stringify(corps), { status: statut, headers });
}

function nettoyer(texte) {
  const brut = String(texte || '');
  const data = JSON.parse(brut.slice(brut.indexOf('{'), brut.lastIndexOf('}') + 1));
  const items = (Array.isArray(data.items) ? data.items : []).slice(0, 10).map((x) => ({
    name: String(x.name || '').trim().slice(0, 60),
    portion: String(x.portion || '').trim().slice(0, 40),
    cal: Math.max(0, Math.min(3000, Math.round(Number(x.cal) || 0))),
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
  console.log('demande lue');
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

  let dernier = '';
  for (const modele of MODELES) {
    if (Date.now() - debut > 40000) { dernier = 'trop long'; break; }
    const adresse = 'https://generativelanguage.googleapis.com/v1beta/models/' + modele + ':generateContent';
    const options = { method: 'POST', headers: { 'x-goog-api-key': cle, 'Content-Type': 'application/json' }, body: demande };
    const r = await appel(adresse, options, 20000);
    console.log(modele, r ? r.status : 'aucune réponse');
    if (!r) { dernier = 'Google répond pas'; continue; }
    if (!r.ok) { // modèle retiré, quota atteint ou surcharge : on essaie le suivant
      dernier = String(r.status);
      const detail = await r.text().catch(() => '');
      if (r.status !== 429 && /API key|API_KEY/i.test(detail)) {
        return rep({ erreur: 'La clé Gemini est refusée par Google. Vérifie-la dans Supabase.' }, 502);
      }
      continue;
    }
    try {
      const j = await r.json();
      const morceaux = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
      const sortie = (morceaux || []).map((p) => p.text || '').join('');
      return rep({ ...nettoyer(sortie), modele });
    } catch (_e) { dernier = 'réponse illisible'; }
  }
  if (dernier === '429') return rep({ erreur: 'La limite gratuite de Google est atteinte. Réessaie plus tard.' }, 502);
  return rep({ erreur: 'L\'estimation a pas marché (' + dernier + '). Réessaie, ou entre le repas à la main.' }, 502);
}

Deno.serve(traiter);
