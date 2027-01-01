// Fonction Supabase « estimer » : reçoit une photo ou une description d'un repas, demande une estimation à Gemini (palier gratuit),
// pis retourne une liste d'aliments avec leurs calories. La clé Gemini reste ici, dans les secrets de Supabase : elle va jamais dans l'app.
// Secret requis : GEMINI_API_KEY. Optionnel : GEMINI_MODELS (liste séparée par des virgules, pour changer de modèle sans toucher au code).

const SUPABASE_URL = 'https://ofxlalitkdbkwoyspzbk.supabase.co';
const CLE_PUBLIQUE = 'sb_publishable_shk0WlA6XebTPGESEkJQ5A_YWUdOY-c'; // clé publique, la même que dans l'app
const MODELES = 'gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const CONSIGNE = `Tu estimes les calories d'un repas pour une app de suivi alimentaire utilisée au Québec.
À partir de la photo et/ou de la description, liste chaque aliment ou boisson, avec une portion estimée et les calories (kcal) de cette portion.
Règles :
- Réponds seulement avec du JSON, sans texte autour, sous cette forme : {"items":[{"name":"...","portion":"...","cal":123}],"note":"..."}
- "name" : court, en français d'ici (ex. « Pâté chinois », « Rôties au beurre »). "portion" : en mots simples (ex. « 1 tasse », « 2 tranches », « 1 assiette »).
- "cal" : un nombre entier. Compte le gras de cuisson, les sauces pis les vinaigrettes probables.
- Au plus 8 aliments. Regroupe ce qui va ensemble (ex. un sandwich = un seul aliment).
- "note" : une phrase courte sur la plus grosse incertitude (ex. « La quantité de beurre est pas visible. »).
- Si ce n'est pas de la nourriture ou si c'est illisible : "items" vide, pis "note" explique pourquoi.`;

const rep = (corps, statut = 200) => new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, 'Content-Type': 'application/json' } });

function nettoyer(texte) {
  const brut = String(texte || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const debut = brut.indexOf('{'), fin = brut.lastIndexOf('}');
  const data = JSON.parse(debut >= 0 && fin > debut ? brut.slice(debut, fin + 1) : brut);
  const items = (Array.isArray(data.items) ? data.items : []).slice(0, 10).map((x) => ({
    name: String(x.name || '').trim().slice(0, 60),
    portion: String(x.portion || '').trim().slice(0, 40),
    cal: Math.max(0, Math.min(3000, Math.round(Number(x.cal) || 0))),
  })).filter((x) => x.name);
  return { items, note: String(data.note || '').trim().slice(0, 200) };
}

async function traiter(req) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return rep({ erreur: 'Méthode non permise.' }, 405);

  // Seul un utilisateur connecté à l'app peut s'en servir.
  const auth = req.headers.get('Authorization') || '';
  const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { Authorization: auth, apikey: CLE_PUBLIQUE } }).catch(() => null);
  if (!u || !u.ok) return rep({ erreur: 'Connecte-toi à la synchro pour utiliser l\'estimation.' }, 401);

  const cle = Deno.env.get('GEMINI_API_KEY');
  if (!cle) return rep({ erreur: 'La clé Gemini est pas configurée dans Supabase.' }, 500);

  let corps;
  try { corps = await req.json(); } catch (_e) { return rep({ erreur: 'Demande illisible.' }, 400); }
  const image = typeof corps.image === 'string' ? corps.image : '', texte = String(corps.text || '').trim().slice(0, 500);
  if (!image && !texte) return rep({ erreur: 'Envoie une photo ou une description.' }, 400);
  if (image.length > 2_500_000) return rep({ erreur: 'Photo trop lourde.' }, 413);

  const parts = [];
  if (image) parts.push({ inline_data: { mime_type: corps.mime === 'image/png' ? 'image/png' : 'image/jpeg', data: image } });
  parts.push({ text: CONSIGNE + (texte ? '\n\nDescription donnée par la personne : ' + texte : '') });
  const demande = JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });

  let dernier = '';
  for (const modele of (Deno.env.get('GEMINI_MODELS') || MODELES).split(',').map((m) => m.trim()).filter(Boolean)) {
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': cle, 'Content-Type': 'application/json' }, body: demande,
      });
    } catch (_e) { dernier = 'réseau'; continue; }
    if (!r.ok) { // modèle retiré, quota atteint ou surcharge : on essaie le suivant
      dernier = String(r.status);
      if (r.status === 400 || r.status === 401 || r.status === 403) { const t = await r.text().catch(() => ''); if (/API key|API_KEY|permission/i.test(t)) return rep({ erreur: 'La clé Gemini est refusée par Google. Vérifie-la dans les secrets de Supabase.' }, 502); }
      continue;
    }
    try {
      const j = await r.json();
      const sortie = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
      return rep({ ...nettoyer(sortie), modele });
    } catch (_e) { dernier = 'réponse illisible'; }
  }
  return rep({ erreur: dernier === '429' ? 'La limite gratuite de Google est atteinte pour l\'instant. Réessaie plus tard.' : 'L\'estimation a pas marché (' + dernier + '). Réessaie, ou entre le repas à la main.' }, 502);
}

Deno.serve(traiter);
