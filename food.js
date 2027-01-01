'use strict';
/* Ajout d'un aliment : recherche dans une liste d'aliments courants, quantité, pis scan de code-barres (Open Food Facts).
   Les calories de la liste sont des approximations pour une portion typique. */

const FOODS = `Œuf|1 gros|78
Œuf brouillé|1 œuf|100
Omelette nature|2 œufs|190
Rôtie de pain blanc|1 tranche|80
Rôtie de pain brun|1 tranche|75
Pain|1 tranche|80
Beurre|1 c. à thé|35
Margarine|1 c. à thé|35
Beurre d'arachide|1 c. à soupe|95
Confiture|1 c. à soupe|50
Cretons|1 c. à soupe|45
Fromage à la crème|1 c. à soupe|50
Bagel nature|1|270
Muffin anglais|1|130
Croissant|1|230
Muffin aux bleuets|1 moyen|380
Crêpe|1 moyenne|110
Gaufre|1|200
Pain doré|1 tranche|150
Sirop d'érable|1 c. à soupe|52
Céréales sucrées|1 tasse|150
Gruau nature|1 tasse cuit|160
Gruau instantané aromatisé|1 sachet|130
Granola|1/2 tasse|220
Yogourt nature|175 g|100
Yogourt aux fruits|175 g|150
Yogourt grec nature|175 g|100
Bacon|1 tranche|45
Saucisse à déjeuner|1|85
Jambon tranché|2 tranches|60
Fèves au lard|1/2 tasse|190
Patates rissolées|1/2 tasse|160
Café noir|1 tasse|2
Café 1 lait 1 sucre|1 tasse|35
Café 2 laits|1 tasse|40
Café 2 crèmes 2 sucres|1 tasse|100
Café latte|1 moyen|190
Cappuccino|1 moyen|120
Thé|1 tasse|2
Lait 2 %|1 tasse|130
Lait au chocolat|1 tasse|190
Chocolat chaud|1 tasse|190
Jus d'orange|1 tasse|110
Jus de pomme|1 tasse|115
Smoothie aux fruits|1 tasse|180
Liqueur|1 canette 355 ml|150
Liqueur diète|1 canette|0
Eau pétillante|1 canette|0
Boisson énergisante|250 ml|110
Boisson pour sportifs|591 ml|140
Bière|1 bouteille 341 ml|150
Bière légère|1 bouteille 341 ml|100
Vin|1 verre 150 ml|125
Spiritueux|1 oz|65
Pomme|1 moyenne|95
Banane|1 moyenne|105
Orange|1 moyenne|65
Clémentine|1|35
Poire|1 moyenne|100
Pêche|1 moyenne|60
Raisins|1 tasse|105
Fraises|1 tasse|50
Bleuets|1 tasse|85
Framboises|1 tasse|65
Melon d'eau|1 tasse|45
Cantaloup|1 tasse|55
Ananas|1 tasse|80
Kiwi|1|45
Mangue|1|200
Avocat|1/2|160
Compote de pommes non sucrée|1/2 tasse|50
Carotte|1 moyenne|25
Céleri|1 branche|6
Concombre|1/2|20
Tomate|1 moyenne|22
Poivron|1|30
Brocoli cuit|1 tasse|55
Chou-fleur|1 tasse|30
Haricots verts|1 tasse|40
Maïs en épi|1 épi|90
Petits pois|1/2 tasse|60
Champignons|1 tasse|20
Épinards crus|1 tasse|7
Salade verte sans vinaigrette|2 tasses|20
Vinaigrette|1 c. à soupe|70
Vinaigrette légère|1 c. à soupe|25
Salade César avec vinaigrette|1 bol|350
Salade de chou crémeuse|1/2 tasse|150
Riz blanc cuit|1 tasse|205
Riz brun cuit|1 tasse|215
Pâtes cuites nature|1 tasse|220
Spaghetti sauce à la viande|1 assiette|550
Macaroni au fromage|1 tasse|350
Lasagne|1 portion|400
Pomme de terre au four|1 moyenne|160
Patates pilées|1 tasse|210
Frites|portion moyenne|380
Patate douce|1 moyenne|115
Pain à hamburger|1|140
Pain à hot-dog|1|120
Tortilla|1 grande|210
Pita|1|165
Quinoa cuit|1 tasse|220
Couscous cuit|1 tasse|175
Poitrine de poulet grillée|100 g|165
Cuisse de poulet avec peau|1|210
Ailes de poulet|6|480
Croquettes de poulet|6|280
Poulet frit|2 morceaux|500
Bœuf haché cuit|100 g|250
Steak|150 g|350
Rôti de bœuf|100 g|190
Côtelette de porc|1|220
Filet de porc|100 g|145
Jambon cuit|100 g|145
Dinde tranchée|100 g|135
Saucisse|1 grosse|280
Boulettes de viande|4|280
Saumon|150 g|310
Poisson blanc|150 g|160
Poisson pané|2 filets|280
Thon en conserve égoutté|1 boîte|120
Crevettes|100 g|100
Tofu ferme|100 g|145
Légumineuses cuites|1/2 tasse|115
Pâté chinois|1 portion|450
Tourtière|1 pointe|450
Pâté au poulet|1 portion|480
Ragoût de boulettes|1 portion|400
Chili|1 tasse|290
Quiche|1 pointe|380
Soupe aux légumes|1 tasse|90
Soupe poulet et nouilles|1 tasse|75
Soupe aux pois|1 tasse|190
Crème de légumes|1 tasse|150
Hamburger|1|300
Cheeseburger|1|350
Burger double avec fromage|1|750
Hot-dog|1|280
Poutine|petite|550
Poutine|régulière|900
Pizza au fromage|1 pointe|285
Pizza toute garnie|1 pointe|330
Sous-marin|6 pouces|450
Sandwich au jambon|1|350
Sandwich au poulet|1|420
Sandwich aux œufs|1|350
Club sandwich sans frites|1|600
Grilled cheese|1|400
Wrap au poulet|1|450
Taco|1|170
Burrito|1|500
Sushis|6 morceaux|250
Pad thaï|1 assiette|800
Riz frit|1 tasse|330
Poulet Général Tao avec riz|1 portion|850
Rouleau impérial|1|150
Shish taouk|1 assiette|800
Shawarma en pita|1|550
Rondelles d'oignon|1 portion|400
Fromage cheddar|30 g|115
Fromage en grains|50 g|200
Fromage mozzarella|30 g|85
Fromage cottage|1/2 tasse|100
Tranche de fromage|1|70
Bâtonnet de fromage|1|70
Crème 15 %|1 c. à soupe|25
Crème sure|1 c. à soupe|25
Crème glacée|1/2 tasse|145
Crème glacée molle|1 cornet moyen|230
Popsicle|1|45
Chips|petit sac 40 g|220
Maïs soufflé nature|3 tasses|100
Craquelins|6|80
Barre tendre|1|120
Barre protéinée|1|200
Barre de chocolat|1|230
Chocolat noir|2 carrés|110
Biscuit aux brisures de chocolat|1|80
Beigne|1|260
Gâteau|1 morceau|350
Tarte aux pommes|1 pointe|300
Tarte au sucre|1 pointe|410
Brownie|1|240
Pouding|1 coupe|110
Jello|1 coupe|70
Noix mélangées|1/4 tasse|200
Amandes|1/4 tasse|205
Arachides|1/4 tasse|210
Raisins secs|1/4 tasse|110
Houmous|2 c. à soupe|70
Trempette crémeuse|2 c. à soupe|120
Bonbons|petite poignée|100
Ketchup|1 c. à soupe|20
Mayonnaise|1 c. à soupe|100
Moutarde|1 c. à thé|5
Sauce BBQ|1 c. à soupe|30
Sauce brune|1/4 tasse|30
Huile d'olive|1 c. à soupe|120
Sucre|1 c. à thé|16
Miel|1 c. à soupe|64`.split('\n').map((l) => { const [name, portion, cal] = l.split('|'); return { name, portion, cal: +cal }; });

const norm = (s) => String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9% ]+/g, ' ').trim();
FOODS.forEach((f) => { f.n = norm(f.name); });

function searchFoods(q, favs) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  if (!toks.length || toks.join('').length < 2) return [];
  const all = (favs || []).map((f) => ({ name: f.name, portion: 'favori', cal: f.cal, n: norm(f.name), fav: true })).concat(FOODS);
  const score = (f) => (f.n.startsWith(toks[0]) ? 0 : f.n.split(' ').some((w) => w.startsWith(toks[0])) ? 1 : 2) + (f.fav ? -0.5 : 0);
  return all.filter((f) => toks.every((t) => f.n.includes(t))).sort((a, b) => score(a) - score(b) || a.n.length - b.n.length).slice(0, 6);
}

/* ---------- Code-barres ---------- */
const SCAN = { stream: null, timer: null };
function stopScan() {
  clearInterval(SCAN.timer); SCAN.timer = null;
  if (SCAN.stream) { SCAN.stream.getTracks().forEach((t) => t.stop()); SCAN.stream = null; }
}
// Résultat : { name, portion, cal } ou une erreur avec un message lisible.
async function lookupBarcode(code) {
  const clean = String(code).replace(/\D/g, '');
  if (clean.length < 8 || clean.length > 14) throw new Error('Ce code-là a pas l\'air d\'un code-barres de produit.');
  let data;
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=product_name,product_name_fr,brands,serving_size,nutriments`);
    data = await res.json();
  } catch (e) { throw new Error('Impossible de joindre la base de produits. Vérifie ta connexion.'); }
  const p = data && data.product;
  if (!p || data.status === 0) throw new Error('Produit introuvable dans la base (code ' + clean + '). Entre-le à la main.');
  const n = p.nutriments || {};
  const kcal = (k) => { const v = n['energy-kcal_' + k]; if (typeof v === 'number') return v; const kj = n['energy-kj_' + k] ?? n['energy_' + k]; return typeof kj === 'number' ? kj / 4.184 : null; };
  const serv = kcal('serving'), cent = kcal('100g');
  if (serv === null && cent === null) throw new Error('Ce produit est dans la base, mais sans ses calories. Entre-les à la main.');
  const name = [p.product_name_fr || p.product_name || 'Produit scanné', p.brands ? p.brands.split(',')[0].trim() : ''].filter(Boolean).join(' · ').slice(0, 60);
  return serv !== null && p.serving_size ? { name, portion: '1 portion (' + p.serving_size + ')', cal: Math.round(serv) } : { name, portion: '100 g ou 100 ml', cal: Math.round(cent ?? serv) };
}

/* ---------- Estimation par IA : photo ou description, envoyée à la fonction « estimer » de Supabase ---------- */
const iaOk = () => typeof CFG !== 'undefined' && !!CFG.ia && typeof SY !== 'undefined' && SY.on && !!SY.user;
// Réduit la photo (1024 px au plus) avant l'envoi : plus rapide, pis ça ménage le forfait de données.
const within = (promise, ms, msg) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error(msg)), ms))]);
// Lit la photo : createImageBitmap d'abord, pis une balise image en secours pour les cells où ça bloque.
function readPhoto(file) {
  const viaImg = () => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('Photo illisible. Essaies-en une autre.')); }; im.src = u; });
  return 'createImageBitmap' in window ? within(createImageBitmap(file), 8000, 'lent').catch(viaImg) : viaImg();
}
async function shrinkPhoto(file) {
  const bmp = await within(readPhoto(file), 20000, 'Ton cell arrive pas à lire cette photo-là. Essaie « Décrire en mots ».'), k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return { image: c.toDataURL('image/jpeg', 0.8).split(',')[1], mime: 'image/jpeg' };
}
async function askIA(body) {
  // Deux étapes séparées, pour savoir laquelle bloque quand ça répond pas.
  if (SY.client.auth && SY.client.auth.getSession) await within(SY.client.auth.getSession(), 10000, 'Ta connexion à la synchro répond pas (code A). Ferme l\'app au complet pis rouvre-la.');
  const { data, error } = await within(SY.client.functions.invoke(CFG.fn || 'estimer', { body }), 60000, 'La fonction dans Supabase a pas répondu après une minute (code B).');
  if (error) {
    let msg = '';
    try { msg = (await error.context.json()).erreur || ''; } catch (e) { /* pas de détail lisible */ }
    if (!msg && error.context && error.context.status === 404) msg = 'La fonction d\'estimation est pas encore installée dans Supabase.';
    throw new Error(msg || (navigator.onLine === false ? 'Pas de connexion. Réessaie quand le réseau sera revenu.' : 'L\'estimation a pas marché. Réessaie, ou entre le repas à la main.'));
  }
  if (!data || !Array.isArray(data.items)) throw new Error('Réponse illisible. Réessaie, ou entre le repas à la main.');
  return data;
}

/* ---------- Fenêtre d'ajout ---------- */
function foodDialog(meal) {
  const p = P(), label = MEALS.find((m) => m[0] === meal)[1], dlg = $('#dlg');
  const st = { name: '', portion: '', cal: '', qty: '1', fav: false, note: '', err: '' };
  const close = () => { stopScan(); dlg.close(); };
  const total = () => { const c = num(st.cal), q = num(st.qty); return c !== null && q !== null && q > 0 ? Math.round(c * q) : null; };

  function form() {
    stopScan();
    const t = total();
    dlg.innerHTML = `<form method="dialog"><h2>Ajouter — ${label}</h2>
      ${(p.combos || []).length || p.favs.length ? `<div class="favs">${(p.combos || []).map((c, i) => `<button type="button" class="combo" data-combo="${i}">${esc(c.name)} · ${nf(c.items.reduce((t, x) => t + x.cal, 0))}</button>`).join('')}${p.favs.map((f, i) => `<button type="button" data-fav="${i}">${esc(f.name)} · ${nf(f.cal)}</button>`).join('')}</div>` : ''}
      <label>Aliment ou repas<input type="text" name="name" value="${esc(st.name)}" placeholder="Tape pour chercher, ex. œuf" autocomplete="off" enterkeyhint="search"></label>
      <div id="f-sug" class="sug"></div>
      ${st.portion ? `<p class="note" id="f-por">Portion : ${esc(st.portion)}${st.note ? ' · ' + esc(st.note) : ''}</p>` : ''}
      <div class="acts"><label>Quantité<input type="text" inputmode="decimal" name="qty" value="${esc(st.qty)}" autocomplete="off"></label>
        <label>Calories par portion<input type="text" inputmode="decimal" name="cal" value="${esc(st.cal)}" placeholder="ex. 450" autocomplete="off"></label></div>
      <p id="f-tot" class="tot">${t === null ? '' : 'Total : ' + nf(t) + ' cal'}</p>
      ${st.err ? `<p class="note" style="color:#8A0F0F">${esc(st.err)}</p>` : ''}
      <label class="check"><input type="checkbox" name="fav" ${st.fav ? 'checked' : ''}>Garder dans mes favoris</label>
      <button type="button" class="btn soft" id="f-scan">Scanner un code-barres</button>
      ${iaOk() ? `<div class="acts"><button type="button" class="btn soft" id="f-photo">Photo du repas</button><button type="button" class="btn soft" id="f-desc">Décrire en mots</button></div>
      <input type="file" id="f-file" accept="image/*" capture="environment" hidden>` : ''}
      <div class="acts"><button type="button" class="btn soft" data-close>Annuler</button><button class="btn">Ajouter</button></div></form>`;
    const f = dlg.querySelector('form'), sug = dlg.querySelector('#f-sug');
    const sync = () => { st.name = f.name.value; st.qty = f.qty.value; st.cal = f.cal.value; st.fav = f.fav.checked; const x = total(); dlg.querySelector('#f-tot').textContent = x === null ? '' : 'Total : ' + nf(x) + ' cal'; };
    const showSug = () => {
      const list = searchFoods(f.name.value, p.favs);
      sug.innerHTML = list.map((x, i) => `<button type="button" data-i="${i}"><span>${esc(x.name)}<small>${esc(x.portion)}</small></span><b>${nf(x.cal)} cal</b></button>`).join('');
      sug.querySelectorAll('button').forEach((b) => { b.onclick = () => { const x = list[+b.dataset.i]; st.name = x.name; st.portion = x.fav ? '' : x.portion; st.cal = String(x.cal); st.qty = f.qty.value || '1'; st.note = x.fav ? '' : 'valeur approximative'; st.err = ''; st.fav = f.fav.checked; form(); dlg.querySelector('[name=qty]').select(); }; });
    };
    f.name.oninput = () => { if (st.portion) { st.portion = ''; st.note = ''; const n = dlg.querySelector('#f-por'); if (n) n.remove(); } sync(); showSug(); };
    f.qty.oninput = f.cal.oninput = f.fav.onchange = sync;
    dlg.querySelectorAll('[data-combo]').forEach((b) => { b.onclick = () => { ensureDay(p, ui.date).meals[meal].push(...p.combos[+b.dataset.combo].items.map((x) => ({ ...x }))); close(); save(); render(); }; });
    dlg.querySelectorAll('[data-fav]').forEach((b) => { b.onclick = () => { ensureDay(p, ui.date).meals[meal].push({ ...p.favs[+b.dataset.fav] }); close(); save(); render(); }; });
    dlg.querySelector('[data-close]').onclick = close;
    dlg.querySelector('#f-scan').onclick = () => { sync(); scan(); };
    if (iaOk()) {
      const file = dlg.querySelector('#f-file');
      dlg.querySelector('#f-photo').onclick = () => { sync(); file.click(); };
      file.onchange = () => { if (file.files[0]) estimate({ file: file.files[0] }); };
      dlg.querySelector('#f-desc').onclick = () => { sync(); describe(); };
    }
    f.onsubmit = (e) => {
      e.preventDefault(); sync();
      const t2 = total(), q = num(st.qty), name = st.name.trim();
      if (!name || t2 === null) { st.err = !name ? 'Écris le nom de l\'aliment.' : 'Entre les calories pis une quantité plus grande que zéro.'; form(); return; }
      const full = name + (q !== 1 ? ' × ' + String(q).replace('.', ',') : '');
      ensureDay(p, ui.date).meals[meal].push({ name: full, cal: t2 });
      if (st.fav && !p.favs.some((x) => x.name.toLowerCase() === full.toLowerCase())) p.favs.push({ name: full, cal: t2 });
      close(); save(); render();
    };
  }

  function found(r) { st.name = r.name; st.portion = r.portion; st.cal = String(r.cal); st.qty = '1'; st.note = 'selon Open Food Facts'; st.err = ''; form(); dlg.querySelector('[name=qty]').select(); }

  async function scan() {
    const can = 'BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    dlg.innerHTML = `<form method="dialog"><h2>Scanner un code-barres</h2>
      ${can ? `<div class="cam"><video id="f-vid" playsinline muted></video><i></i></div><p class="note" id="f-msg">Place le code-barres dans le cadre.</p>` : `<p class="note" id="f-msg">Ce navigateur peut pas lire les codes-barres avec la caméra. Tape les chiffres sous le code-barres.</p>`}
      <label>Ou tape le code<input type="text" inputmode="numeric" name="code" placeholder="ex. 0064100123456" autocomplete="off"></label>
      <div class="acts"><button type="button" class="btn soft" data-back>Retour</button><button class="btn">Chercher</button></div></form>`;
    const f = dlg.querySelector('form'), msg = dlg.querySelector('#f-msg');
    let busy = false;
    const go = async (code) => {
      if (busy) return; busy = true; msg.textContent = 'Recherche du produit…';
      try { const r = await lookupBarcode(code); found(r); } catch (e) { busy = false; msg.textContent = e.message; msg.style.color = '#8A0F0F'; }
    };
    dlg.querySelector('[data-back]').onclick = () => form();
    f.onsubmit = (e) => { e.preventDefault(); if (f.code.value.trim()) go(f.code.value); };
    if (!can) return;
    try {
      SCAN.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      const vid = dlg.querySelector('#f-vid');
      if (!vid) { stopScan(); return; }
      vid.srcObject = SCAN.stream; await vid.play();
      const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
      SCAN.timer = setInterval(async () => {
        if (busy || !SCAN.stream) return;
        try { const codes = await det.detect(vid); if (codes.length) go(codes[0].rawValue); } catch (e) { /* image pas prête : on réessaie au prochain tour */ }
      }, 350);
    } catch (e) { msg.textContent = 'Pas d\'accès à la caméra. Autorise-la pour cette app, ou tape le code.'; }
  }

  /* ----- Estimation par IA (photo ou description) ----- */
  function describe(err) {
    dlg.innerHTML = `<form method="dialog"><h2>Décrire mon repas</h2>
      <label>Ce que t'as mangé, avec les quantités<textarea name="txt" rows="4" placeholder="ex. 2 œufs brouillés, 2 rôties au beurre, un café 2 laits">${esc(st.desc || '')}</textarea></label>
      ${err ? `<p class="note" style="color:#8A0F0F">${esc(err)}</p>` : ''}
      <p class="note">Plus t'es précis sur les quantités, meilleure est l'estimation.</p>
      <div class="acts"><button type="button" class="btn soft" data-back>Retour</button><button class="btn">Estimer</button></div></form>`;
    const f = dlg.querySelector('form');
    dlg.querySelector('[data-back]').onclick = () => form();
    f.onsubmit = (e) => { e.preventDefault(); st.desc = f.txt.value.trim(); if (st.desc) estimate({ text: st.desc }); };
    f.txt.focus();
  }
  async function estimate(src) {
    dlg.innerHTML = `<form method="dialog"><h2>Estimation en cours…</h2><p class="mute" id="f-step">${src.file ? 'Étape 1 sur 2 : je prépare ta photo.' : 'J\'analyse ta description. Ça prend quelques secondes.'}</p>
      <div class="bar"><i class="wait"></i></div><button type="button" class="btn soft" data-back>Annuler</button></form>`;
    let cancelled = false;
    dlg.querySelector('[data-back]').onclick = () => { cancelled = true; form(); };
    try {
      const body = src.file ? { ...(await shrinkPhoto(src.file)), text: '' } : { text: src.text };
      const step = dlg.querySelector('#f-step');
      if (src.file && step) step.textContent = 'Étape 2 sur 2 : photo envoyée (' + Math.round(body.image.length / 1370) + ' Ko), l\'IA l\'analyse. Ça peut prendre jusqu\'à 30 secondes.';
      const r = await askIA(body);
      if (cancelled || !dlg.open) return;
      if (!r.items.length) { const m = r.note || 'Rien de reconnu.'; if (src.file) { st.err = m + ' Essaie une autre photo, ou décris ton repas en mots.'; form(); } else describe(m); return; }
      results(r);
    } catch (e) {
      if (cancelled || !dlg.open) return;
      if (src.file) { st.err = e.message; form(); } else describe(e.message);
    }
  }
  function results(r) {
    const sum = () => [...dlg.querySelectorAll('.est')].filter((row) => row.querySelector('[type=checkbox]').checked).reduce((a, row) => a + (num(row.querySelector('[data-cal]').value) || 0), 0);
    dlg.innerHTML = `<form method="dialog"><h2>Voici mon estimation</h2><p class="mute">Décoche ce qui est pas bon pis corrige les calories au besoin.</p>
      ${r.items.map((x, i) => `<div class="est"><label class="check"><input type="checkbox" checked data-i="${i}"><span>${esc(x.name)}${x.portion ? `<small>${esc(x.portion)}</small>` : ''}</span></label>
        <input type="text" inputmode="numeric" data-cal value="${x.cal}" aria-label="Calories pour ${esc(x.name)}"></div>`).join('')}
      <p class="tot" id="f-tot"></p>
      ${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}
      <p class="note">Estimation faite par une IA de Google : à prendre comme un ordre de grandeur.</p>
      <div class="acts"><button type="button" class="btn soft" data-back>Retour</button><button class="btn">Ajouter au repas</button></div></form>`;
    const f = dlg.querySelector('form'), show = () => { dlg.querySelector('#f-tot').textContent = 'Total : ' + nf(sum()) + ' cal'; };
    f.oninput = f.onchange = show; show();
    dlg.querySelector('[data-back]').onclick = () => form();
    f.onsubmit = (e) => {
      e.preventDefault();
      const picked = [...dlg.querySelectorAll('.est')].map((row, i) => ({ on: row.querySelector('[type=checkbox]').checked, cal: num(row.querySelector('[data-cal]').value), x: r.items[i] })).filter((y) => y.on && y.cal !== null && y.cal >= 0);
      if (!picked.length) return;
      ensureDay(p, ui.date).meals[meal].push(...picked.map((y) => ({ name: y.x.name + (y.x.portion ? ' (' + y.x.portion + ')' : ''), cal: Math.round(y.cal) })));
      close(); save(); render();
    };
  }

  dlg.addEventListener('close', stopScan, { once: true });
  form();
  dlg.showModal();
}

ACT.addFood = (a) => { foodDialog(a.arg); return false; };
