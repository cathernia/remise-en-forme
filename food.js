'use strict';
/* Ajout d'un aliment : recherche dans une liste d'aliments courants, quantité, pis scan de code-barres (Open Food Facts).
   Les calories de la liste sont des approximations pour une portion typique. */

const FOODS = `Œuf|1 gros|78|6|0.5|5
Œuf brouillé|1 œuf|100|7|1|7.5
Omelette nature|2 œufs|190|13|1|15
Rôtie de pain blanc|1 tranche|80|2.5|15|1
Rôtie de pain brun|1 tranche|75|3|13|1
Pain|1 tranche|80|2.5|15|1
Beurre|1 c. à thé|35|0|0|4
Margarine|1 c. à thé|35|0|0|4
Beurre d'arachide|1 c. à soupe|95|4|3|8
Confiture|1 c. à soupe|50|0|13|0
Cretons|1 c. à soupe|45|2.5|0.5|3.5
Fromage à la crème|1 c. à soupe|50|1|1|5
Bagel nature|1|270|10|53|1.5
Muffin anglais|1|130|5|25|1
Croissant|1|230|5|26|12
Muffin aux bleuets|1 moyen|380|5|55|16
Crêpe|1 moyenne|110|3|14|4.5
Gaufre|1|200|5|25|9
Pain doré|1 tranche|150|5|16|7
Sirop d'érable|1 c. à soupe|52|0|13|0
Céréales sucrées|1 tasse|150|2|34|1
Gruau nature|1 tasse cuit|160|6|27|3
Gruau instantané aromatisé|1 sachet|130|3|26|2
Granola|1/2 tasse|220|5|32|8
Yogourt nature|175 g|100|7|10|3
Yogourt aux fruits|175 g|150|6|26|2.5
Yogourt grec nature|175 g|100|17|7|0.5
Bacon|1 tranche|45|3|0|3.5
Saucisse à déjeuner|1|85|4|0.5|7.5
Jambon tranché|2 tranches|60|9|1|2
Fèves au lard|1/2 tasse|190|9|32|3
Patates rissolées|1/2 tasse|160|2|20|8
Café noir|1 tasse|2|0|0|0
Café 1 lait 1 sucre|1 tasse|35|0.5|6|1
Café 2 laits|1 tasse|40|1.5|2.5|2.5
Café 2 crèmes 2 sucres|1 tasse|100|1|10|6
Café latte|1 moyen|190|10|15|9
Cappuccino|1 moyen|120|6|10|6
Thé|1 tasse|2|0|0|0
Lait 2 %|1 tasse|130|9|12|5
Lait au chocolat|1 tasse|190|8|27|5
Chocolat chaud|1 tasse|190|8|27|6
Jus d'orange|1 tasse|110|2|26|0
Jus de pomme|1 tasse|115|0|28|0
Smoothie aux fruits|1 tasse|180|4|38|1.5
Liqueur|1 canette 355 ml|150|0|39|0
Liqueur diète|1 canette|0|0|0|0
Eau pétillante|1 canette|0|0|0|0
Boisson énergisante|250 ml|110|0|28|0
Boisson pour sportifs|591 ml|140|0|36|0
Bière|1 bouteille 341 ml|150|1.5|13|0
Bière légère|1 bouteille 341 ml|100|1|5|0
Vin|1 verre 150 ml|125|0|4|0
Spiritueux|1 oz|65|0|0|0
Pomme|1 moyenne|95|0.5|25|0
Banane|1 moyenne|105|1.5|27|0.5
Orange|1 moyenne|65|1|16|0
Clémentine|1|35|0.5|9|0
Poire|1 moyenne|100|0.5|27|0
Pêche|1 moyenne|60|1|15|0
Raisins|1 tasse|105|1|27|0
Fraises|1 tasse|50|1|12|0.5
Bleuets|1 tasse|85|1|21|0.5
Framboises|1 tasse|65|1.5|15|1
Melon d'eau|1 tasse|45|1|11|0
Cantaloup|1 tasse|55|1.5|13|0
Ananas|1 tasse|80|1|22|0
Kiwi|1|45|1|10|0.5
Mangue|1|200|3|50|1
Avocat|1/2|160|2|9|15
Compote de pommes non sucrée|1/2 tasse|50|0|14|0
Carotte|1 moyenne|25|0.5|6|0
Céleri|1 branche|6|0|1|0
Concombre|1/2|20|1|4|0
Tomate|1 moyenne|22|1|5|0
Poivron|1|30|1|7|0
Brocoli cuit|1 tasse|55|4|11|0.5
Chou-fleur|1 tasse|30|2|6|0
Haricots verts|1 tasse|40|2|9|0
Maïs en épi|1 épi|90|3|19|1.5
Petits pois|1/2 tasse|60|4|11|0
Champignons|1 tasse|20|3|3|0
Épinards crus|1 tasse|7|1|1|0
Salade verte sans vinaigrette|2 tasses|20|1.5|4|0
Vinaigrette|1 c. à soupe|70|0|1|7.5
Vinaigrette légère|1 c. à soupe|25|0|3|1.5
Salade César avec vinaigrette|1 bol|350|8|14|29
Salade de chou crémeuse|1/2 tasse|150|1|14|10
Riz blanc cuit|1 tasse|205|4|45|0.5
Riz brun cuit|1 tasse|215|5|45|2
Pâtes cuites nature|1 tasse|220|8|43|1.5
Spaghetti sauce à la viande|1 assiette|550|28|68|18
Macaroni au fromage|1 tasse|350|12|45|13
Lasagne|1 portion|400|22|35|19
Pomme de terre au four|1 moyenne|160|4|37|0
Patates pilées|1 tasse|210|4|35|7
Frites|portion moyenne|380|4|48|19
Patate douce|1 moyenne|115|2|27|0
Pain à hamburger|1|140|4.5|26|2
Pain à hot-dog|1|120|4|22|2
Tortilla|1 grande|210|6|35|5
Pita|1|165|5.5|33|1
Quinoa cuit|1 tasse|220|8|39|3.5
Couscous cuit|1 tasse|175|6|36|0.5
Poitrine de poulet grillée|100 g|165|31|0|3.5
Cuisse de poulet avec peau|1|210|21|0|14
Ailes de poulet|6|480|40|0|35
Croquettes de poulet|6|280|14|17|17
Poulet frit|2 morceaux|500|35|18|31
Bœuf haché cuit|100 g|250|26|0|16
Steak|150 g|350|40|0|20
Rôti de bœuf|100 g|190|28|0|8
Côtelette de porc|1|220|26|0|12
Filet de porc|100 g|145|26|0|4
Jambon cuit|100 g|145|21|1.5|5.5
Dinde tranchée|100 g|135|25|1|3
Saucisse|1 grosse|280|14|2|24
Boulettes de viande|4|280|18|8|19
Saumon|150 g|310|33|0|19
Poisson blanc|150 g|160|34|0|2
Poisson pané|2 filets|280|14|24|14
Thon en conserve égoutté|1 boîte|120|26|0|1
Crevettes|100 g|100|21|0|1.5
Tofu ferme|100 g|145|15|3|8.5
Légumineuses cuites|1/2 tasse|115|8|20|0.5
Pâté chinois|1 portion|450|24|40|21
Tourtière|1 pointe|450|16|32|28
Pâté au poulet|1 portion|480|18|40|27
Ragoût de boulettes|1 portion|400|26|18|24
Chili|1 tasse|290|20|25|12
Quiche|1 pointe|380|13|22|26
Soupe aux légumes|1 tasse|90|3|17|1
Soupe poulet et nouilles|1 tasse|75|4|9|2.5
Soupe aux pois|1 tasse|190|11|30|3
Crème de légumes|1 tasse|150|3|15|8.5
Hamburger|1|300|15|30|13
Cheeseburger|1|350|18|31|17
Burger double avec fromage|1|750|42|40|46
Hot-dog|1|280|10|24|16
Poutine|petite|550|17|55|29
Poutine|régulière|900|28|90|47
Pizza au fromage|1 pointe|285|12|36|10
Pizza toute garnie|1 pointe|330|14|36|14
Sous-marin|6 pouces|450|22|50|18
Sandwich au jambon|1|350|18|34|15
Sandwich au poulet|1|420|26|36|19
Sandwich aux œufs|1|350|13|32|19
Club sandwich sans frites|1|600|34|42|32
Grilled cheese|1|400|15|30|24
Wrap au poulet|1|450|26|40|20
Taco|1|170|8|13|10
Burrito|1|500|22|58|20
Sushis|6 morceaux|250|9|45|3.5
Pad thaï|1 assiette|800|30|105|28
Riz frit|1 tasse|330|8|45|13
Poulet Général Tao avec riz|1 portion|850|32|105|33
Rouleau impérial|1|150|4|16|8
Shish taouk|1 assiette|800|45|85|31
Shawarma en pita|1|550|30|48|26
Rondelles d'oignon|1 portion|400|5|45|22
Fromage cheddar|30 g|115|7|0.5|9.5
Fromage en grains|50 g|200|12|1|16.5
Fromage mozzarella|30 g|85|6|1|6.5
Fromage cottage|1/2 tasse|100|13|5|3
Tranche de fromage|1|70|4|1|5.5
Bâtonnet de fromage|1|70|6|0.5|5
Crème 15 %|1 c. à soupe|25|0.5|0.5|2.5
Crème sure|1 c. à soupe|25|0.5|0.5|2.5
Crème glacée|1/2 tasse|145|2.5|17|7.5
Crème glacée molle|1 cornet moyen|230|6|36|7
Popsicle|1|45|0|11|0
Chips|petit sac 40 g|220|2.5|21|14
Maïs soufflé nature|3 tasses|100|3|19|1
Craquelins|6|80|1.5|12|3
Barre tendre|1|120|2|20|4
Barre protéinée|1|200|15|22|6
Barre de chocolat|1|230|3|27|13
Chocolat noir|2 carrés|110|1.5|9|8
Biscuit aux brisures de chocolat|1|80|1|11|4
Beigne|1|260|4|31|14
Gâteau|1 morceau|350|4|50|15
Tarte aux pommes|1 pointe|300|2.5|43|14
Tarte au sucre|1 pointe|410|4|60|17
Brownie|1|240|3|33|11
Pouding|1 coupe|110|2|20|3
Jello|1 coupe|70|1.5|17|0
Noix mélangées|1/4 tasse|200|6|7|17.5
Amandes|1/4 tasse|205|7.5|7.5|18
Arachides|1/4 tasse|210|9.5|6|18
Raisins secs|1/4 tasse|110|1|29|0
Houmous|2 c. à soupe|70|2|5|5
Trempette crémeuse|2 c. à soupe|120|0.5|2|12.5
Bonbons|petite poignée|100|0|25|0
Ketchup|1 c. à soupe|20|0|5|0
Mayonnaise|1 c. à soupe|100|0|0|11
Moutarde|1 c. à thé|5|0|0.5|0.5
Sauce BBQ|1 c. à soupe|30|0|7|0
Sauce brune|1/4 tasse|30|1|4|1
Huile d'olive|1 c. à soupe|120|0|0|13.5
Sucre|1 c. à thé|16|0|4|0
Miel|1 c. à soupe|64|0|17|0`.split('\n').map((l) => { const [name, portion, cal, pr, gl, li] = l.split('|'); return { name, portion, cal: +cal, pr: +pr, gl: +gl, li: +li }; });

/* Macros d'un aliment : pr (protéines), gl (glucides), li (lipides), en grammes. Absents quand on les connaît pas. */
const MK = ['pr', 'gl', 'li'];
const r1 = (x) => Math.round(x * 10) / 10;
// Recopie les macros connus de « src » dans « item », multipliés par k (quantité ou correction des calories).
function withMac(item, src, k) {
  MK.forEach((m) => { const v = typeof src[m] === 'string' ? num(src[m]) : src[m]; if (typeof v === 'number' && isFinite(v) && v >= 0) item[m] = r1(v * k); });
  return item;
}

const norm = (s) => String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9% ]+/g, ' ').trim();
FOODS.forEach((f) => { f.n = norm(f.name); });

function searchFoods(q, favs) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  if (!toks.length || toks.join('').length < 2) return [];
  const all = (favs || []).map((f) => (withMac({ name: f.name, portion: 'favori', cal: f.cal, n: norm(f.name), fav: true }, f, 1))).concat(FOODS);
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
  const bySrv = serv !== null && p.serving_size, k = bySrv ? 'serving' : (cent !== null ? '100g' : 'serving');
  const mac = { pr: n['proteins_' + k], gl: n['carbohydrates_' + k], li: n['fat_' + k] };
  return withMac(bySrv ? { name, portion: '1 portion (' + p.serving_size + ')', cal: Math.round(serv) } : { name, portion: '100 g ou 100 ml', cal: Math.round(cent ?? serv) }, mac, 1);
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
  const st = { name: '', portion: '', cal: '', qty: '1', fav: false, note: '', err: '', pr: '', gl: '', li: '' };
  const fr = (v) => (typeof v === 'number' ? String(v).replace('.', ',') : '');
  const setMac = (x) => { MK.forEach((m) => { st[m] = fr(x[m]); }); };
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
      <div class="three mac3"><label>Protéines (g)<input type="text" inputmode="decimal" name="pr" value="${esc(st.pr)}" autocomplete="off"></label>
        <label>Glucides (g)<input type="text" inputmode="decimal" name="gl" value="${esc(st.gl)}" autocomplete="off"></label>
        <label>Lipides (g)<input type="text" inputmode="decimal" name="li" value="${esc(st.li)}" autocomplete="off"></label></div>
      <p class="note">Par portion, si tu les connais. Laisse vide sinon.</p>
      <p id="f-tot" class="tot">${t === null ? '' : 'Total : ' + nf(t) + ' cal'}</p>
      ${st.err ? `<p class="note" style="color:#8A0F0F">${esc(st.err)}</p>` : ''}
      <label class="check"><input type="checkbox" name="fav" ${st.fav ? 'checked' : ''}>Garder dans mes favoris</label>
      <button type="button" class="btn soft" id="f-scan">Scanner un code-barres</button>
      ${iaOk() ? `<div class="acts"><button type="button" class="btn soft" id="f-photo">Photo du repas</button><button type="button" class="btn soft" id="f-desc">Décrire en mots</button></div>
      <input type="file" id="f-file" accept="image/*" capture="environment" hidden>` : ''}
      <div class="acts"><button type="button" class="btn soft" data-close>Annuler</button><button class="btn">Ajouter</button></div></form>`;
    const f = dlg.querySelector('form'), sug = dlg.querySelector('#f-sug');
    const sync = () => { st.name = f.name.value; st.qty = f.qty.value; st.cal = f.cal.value; st.fav = f.fav.checked; MK.forEach((m) => { st[m] = f[m].value; }); const x = total(); dlg.querySelector('#f-tot').textContent = x === null ? '' : 'Total : ' + nf(x) + ' cal'; };
    const showSug = () => {
      const list = searchFoods(f.name.value, p.favs);
      sug.innerHTML = list.map((x, i) => `<button type="button" data-i="${i}"><span>${esc(x.name)}<small>${esc(x.portion)}</small></span><b>${nf(x.cal)} cal</b></button>`).join('');
      sug.querySelectorAll('button').forEach((b) => { b.onclick = () => { const x = list[+b.dataset.i]; st.name = x.name; st.portion = x.fav ? '' : x.portion; st.cal = String(x.cal); setMac(x); st.qty = f.qty.value || '1'; st.note = x.fav ? '' : 'valeur approximative'; st.err = ''; st.fav = f.fav.checked; form(); dlg.querySelector('[name=qty]').select(); }; });
    };
    f.name.oninput = () => { if (st.portion) { st.portion = ''; st.note = ''; const n = dlg.querySelector('#f-por'); if (n) n.remove(); MK.forEach((m) => { f[m].value = ''; }); } sync(); showSug(); };
    f.qty.oninput = f.cal.oninput = f.fav.onchange = f.pr.oninput = f.gl.oninput = f.li.oninput = sync;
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
      const item = withMac({ name: full, cal: t2 }, st, q);
      ensureDay(p, ui.date).meals[meal].push(item);
      if (st.fav && !p.favs.some((x) => x.name.toLowerCase() === full.toLowerCase())) p.favs.push({ ...item });
      close(); save(); render();
    };
  }

  function found(r) { st.name = r.name; st.portion = r.portion; st.cal = String(r.cal); setMac(r); st.qty = '1'; st.note = 'selon Open Food Facts'; st.err = ''; form(); dlg.querySelector('[name=qty]').select(); }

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
      ensureDay(p, ui.date).meals[meal].push(...picked.map((y) => withMac({ name: y.x.name + (y.x.portion ? ' (' + y.x.portion + ')' : ''), cal: Math.round(y.cal) }, y.x, y.x.cal > 0 ? y.cal / y.x.cal : 1)));
      close(); save(); render();
    };
  }

  dlg.addEventListener('close', stopScan, { once: true });
  form();
  dlg.showModal();
}

ACT.addFood = (a) => { foodDialog(a.arg); return false; };
