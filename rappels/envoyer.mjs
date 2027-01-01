// Envoie les rappels dus. Lancé aux 5 minutes par Supabase (pg_cron → workflow_dispatch), avec le passage planifié de GitHub en secours.
// Secrets requis dans GitHub : SUPABASE_SECRET_KEY et VAPID_PRIVATE_KEY.
import fs from 'node:fs';
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import { rappelsDus, maintenant } from './logique.mjs';

const cfg = fs.readFileSync(new URL('../config.js', import.meta.url), 'utf8');
const lire = (k) => (new RegExp(k + ":\\s*'([^']*)'").exec(cfg) || [])[1] || '';
const url = lire('url'), vapid = lire('vapid');
const { SUPABASE_SECRET_KEY, VAPID_PRIVATE_KEY } = process.env;
if (!url || !vapid || !SUPABASE_SECRET_KEY || !VAPID_PRIVATE_KEY) {
  console.log('Rappels pas encore configurés (clé publique ou secrets manquants). Rien à faire.');
  process.exit(0);
}

webpush.setVapidDetails('https://cathernia.github.io/remise-en-forme/', vapid, VAPID_PRIVATE_KEY);
const sb = createClient(url, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const [{ data: subs, error: e1 }, { data: profils, error: e2 }] = await Promise.all([
  sb.from('push_subs').select('endpoint,user_id,cle,sub,sent,tz'),
  sb.from('profils').select('user_id,cle,data')
]);
if (e1 || e2) { console.error('Lecture impossible :', (e1 || e2).message); process.exit(1); }

let envoyes = 0, retires = 0;
for (const s of subs) {
  const profil = (profils.find((p) => p.user_id === s.user_id && p.cle === s.cle) || {}).data;
  if (!profil) continue;
  const now = maintenant(s.tz || 'America/Toronto');
  const sent = Object.fromEntries(Object.entries(s.sent || {}).filter(([, d]) => String(d).startsWith(now.date))); // on oublie les jours passés
  let change = Object.keys(sent).length !== Object.keys(s.sent || {}).length, mort = false;
  for (const r of rappelsDus(profil, sent, now)) {
    try {
      await webpush.sendNotification(s.sub, JSON.stringify({ title: r.title, body: r.body, tag: r.key }), { TTL: 3600 });
      sent[r.key] = r.mark; change = true; envoyes++;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) { mort = true; break; } // abonnement expiré ou app désinstallée
      console.error('Envoi raté :', err.statusCode || err.message);
    }
  }
  if (mort) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); retires++; }
  else if (change) await sb.from('push_subs').update({ sent }).eq('endpoint', s.endpoint);
}
console.log(`${subs.length} abonnement(s), ${envoyes} rappel(s) envoyé(s), ${retires} abonnement(s) expiré(s) retiré(s).`);
