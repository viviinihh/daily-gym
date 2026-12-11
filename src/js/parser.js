import { allFoods } from './foods.js';

/**
 * Pengurai teks makanan bebas, contoh:
 *   "2 piring nasi, ayam goreng 1 potong, telur rebus 2 butir dan es teh manis"
 *   "dada ayam 150g + brokoli, kopi susu 1 gelas, kue lapis 150 kkal"
 */

const UNITS = {
  g: ['g', 'gr', 'gram', 'grm'],
  kg: ['kg', 'kilo'],
  ml: ['ml'],
  l: ['l', 'liter', 'ltr'],
  piring: ['piring', 'plate'],
  porsi: ['porsi', 'prs', 'serving'],
  potong: ['potong', 'ptg', 'pcs', 'pc', 'slice', 'iris', 'irisan'],
  butir: ['butir', 'btr'],
  buah: ['buah', 'bh', 'biji'],
  sdm: ['sdm', 'tbsp', 'sendok'],
  sdt: ['sdt', 'tsp'],
  gelas: ['gelas', 'glass', 'gls'],
  cangkir: ['cangkir'],
  cup: ['cup'],
  mangkok: ['mangkok', 'mangkuk', 'bowl'],
  bungkus: ['bungkus', 'bks', 'pack'],
  sachet: ['sachet', 'saset'],
  lembar: ['lembar', 'lbr'],
  scoop: ['scoop', 'skop', 'takar'],
  tusuk: ['tusuk', 'tsk'],
  ekor: ['ekor'],
  centong: ['centong', 'sentong'],
  kaleng: ['kaleng', 'can'],
  botol: ['botol', 'btl'],
  kotak: ['kotak', 'box'],
  genggam: ['genggam'],
  keping: ['keping', 'kpg'],
  batang: ['batang', 'bar'],
  tongkol: ['tongkol'],
};
const UNIT_MAP = {};
for (const [canon, list] of Object.entries(UNITS)) for (const a of list) UNIT_MAP[a] = canon;

/** Satuan "satu porsi" — jika makanan tidak punya ukuran khusus, dianggap = 1 porsi standar. */
const PORTION_UNITS = new Set(['porsi', 'piring', 'potong', 'buah', 'butir', 'bungkus', 'sachet', 'ekor', 'tusuk', 'lembar', 'keping', 'batang', 'tongkol', 'kotak']);
/** Perkiraan gram untuk satuan rumah tangga bila makanan tidak punya ukuran khusus. */
const GENERIC = { sdm: 15, sdt: 5, gelas: 250, cangkir: 240, cup: 240, mangkok: 250, centong: 75, genggam: 30, kaleng: 330, botol: 500, scoop: 30 };

const NUM_WORDS = {
  setengah: 0.5, seperempat: 0.25, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6,
  tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, selusin: 12, sedikit: 0.5,
};
const FILLER = new Set(['x', 'dan', 'yg', 'yang', 'pakai', 'pake', 'dengan', 'sama', 'lagi', 'aja', 'saja', 'makan', 'minum', 'tadi', 'ditambah', 'tambah', 'plus', 'kira', 'sekitar', 'kurang', 'lebih', 'lebih']);

export function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/½/g, ' 0.5 ')
    .replace(/¼/g, ' 0.25 ')
    .replace(/sendok\s+makan/g, 'sdm')
    .replace(/sendok\s+teh/g, 'sdt')
    .replace(/[-_]/g, ' ')
    .replace(/[^a-z0-9./\s]/g, ' ')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumber(tok) {
  if (tok == null) return null;
  if (/^\d+(\.\d+)?$/.test(tok)) return parseFloat(tok);
  const fr = tok.match(/^(\d+)\/(\d+)$/);
  if (fr && +fr[2] !== 0) return +fr[1] / +fr[2];
  if (tok in NUM_WORDS) return NUM_WORDS[tok];
  return null;
}

/** "sepiring" → { qty: 1, unit: 'piring' } */
function seUnit(tok) {
  if (!tok || !tok.startsWith('se') || tok in NUM_WORDS) return null;
  const u = UNIT_MAP[tok.slice(2)];
  return u ? { qty: 1, unit: u } : null;
}

export function splitSegments(text) {
  return String(text || '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .split(/[\n,;+]|\s+dan\s+|\s+&\s+|\s+plus\s+|\s+sama\s+|\s+pakai\s+|\s+pake\s+|\s+dengan\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

let aliasCache = { key: null, list: [] };
function aliasIndex(foods) {
  // cache sederhana berdasarkan jumlah & id makanan custom
  const key = foods.map((f) => f.id).join('|');
  if (aliasCache.key === key) return aliasCache.list;
  const list = [];
  foods.forEach((food, order) => {
    for (const a of food.aliases) {
      const toks = norm(a).split(' ').filter(Boolean);
      if (toks.length) list.push({ food, toks, order });
    }
  });
  // alias terpanjang dulu; makanan custom (order kecil) menang jika sama panjang
  list.sort((x, y) => y.toks.length - x.toks.length || y.toks.join(' ').length - x.toks.join(' ').length || x.order - y.order);
  aliasCache = { key, list };
  return list;
}

function gramsFor(food, qty, unit) {
  if (!unit) return qty * food.portion;
  if (unit === 'g' || unit === 'ml') return qty;
  if (unit === 'kg' || unit === 'l') return qty * 1000;
  if (food.units && food.units[unit]) return qty * food.units[unit];
  if (PORTION_UNITS.has(unit)) return qty * food.portion;
  if (GENERIC[unit]) return qty * GENERIC[unit];
  return qty * food.portion;
}

const fmtQty = (q) => (Number.isInteger(q) ? String(q) : String(Math.round(q * 100) / 100).replace('.', ','));

function parseSegment(raw, foods) {
  let text = norm(raw);
  let manualKcal = null;
  const mk = text.match(/(\d+(?:\.\d+)?)\s*(kkal|kcal|kal|cal|kalori)\b/);
  if (mk) {
    manualKcal = parseFloat(mk[1]);
    text = text.replace(mk[0], ' ').replace(/\s+/g, ' ').trim();
  }
  const toks = text ? text.split(' ') : [];
  const claimed = new Array(toks.length).fill(false);

  // 1) temukan makanan (alias terpanjang dulu, tidak boleh tumpang tindih)
  const found = [];
  for (const { food, toks: at } of aliasIndex(foods)) {
    for (let i = 0; i + at.length <= toks.length; i++) {
      let ok = true;
      for (let j = 0; j < at.length; j++) {
        if (claimed[i + j] || toks[i + j] !== at[j]) { ok = false; break; }
      }
      if (ok) {
        for (let j = 0; j < at.length; j++) claimed[i + j] = true;
        found.push({ food, start: i, end: i + at.length });
      }
    }
  }
  found.sort((a, b) => a.start - b.start);

  const isQty = (i) => i >= 0 && i < toks.length && !claimed[i] && toNumber(toks[i]) != null;
  const isUnit = (i) => i >= 0 && i < toks.length && !claimed[i] && UNIT_MAP[toks[i]];
  const isSe = (i) => i >= 0 && i < toks.length && !claimed[i] && seUnit(toks[i]);

  // 2) cari jumlah & satuan di sekitar tiap makanan
  const items = found.map(({ food, start, end }) => {
    let qty = null;
    let unit = null;
    const take = (...idx) => idx.forEach((k) => (claimed[k] = true));

    if (isUnit(start - 1) && isQty(start - 2)) { qty = toNumber(toks[start - 2]); unit = UNIT_MAP[toks[start - 1]]; take(start - 1, start - 2); }
    else if (isSe(start - 1)) { ({ qty, unit } = seUnit(toks[start - 1])); take(start - 1); }
    else if (isQty(start - 1)) { qty = toNumber(toks[start - 1]); take(start - 1); }
    else if (isQty(end)) {
      qty = toNumber(toks[end]); take(end);
      if (isUnit(end + 1)) { unit = UNIT_MAP[toks[end + 1]]; take(end + 1); }
    } else if (isSe(end)) { ({ qty, unit } = seUnit(toks[end])); take(end); }
    else if (isUnit(start - 1)) { unit = UNIT_MAP[toks[start - 1]]; take(start - 1); }
    else if (isUnit(end)) { unit = UNIT_MAP[toks[end]]; take(end); }

    if (qty == null) qty = 1;
    const grams = gramsFor(food, qty, unit);
    const k = grams / 100;
    const label = unit ? `${fmtQty(qty)} ${unit}` : qty === 1 ? food.portionLabel : `${fmtQty(qty)} × ${food.portionLabel}`;
    return {
      name: food.name, foodId: food.id, qty, unit, label,
      grams: Math.round(grams),
      kcal: food.kcal * k, p: food.p * k, c: food.c * k, f: food.f * k,
      matched: true, manual: false,
    };
  });

  const leftovers = toks.filter((t, i) => !claimed[i] && !FILLER.has(t) && toNumber(t) == null && !UNIT_MAP[t] && !seUnit(t));

  if (manualKcal != null) {
    if (items.length) {
      const it = items[items.length - 1];
      const ratio = it.kcal > 0 ? manualKcal / it.kcal : 0;
      Object.assign(it, { kcal: manualKcal, p: it.p * ratio, c: it.c * ratio, f: it.f * ratio, manual: true });
    } else {
      const name = leftovers.join(' ') || raw.trim();
      items.push({ name: capitalize(name), foodId: null, qty: 1, unit: null, label: 'manual', grams: 0, kcal: manualKcal, p: 0, c: 0, f: 0, matched: true, manual: true });
      return { items, ignored: [] };
    }
  }

  if (!items.length) {
    const name = leftovers.join(' ') || raw.trim();
    return { items: [{ name: capitalize(name), foodId: null, label: '—', grams: 0, kcal: 0, p: 0, c: 0, f: 0, matched: false, raw: raw.trim() }], ignored: [] };
  }
  return { items, ignored: leftovers };
}

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function parseMeal(text, customFoods = []) {
  const foods = allFoods(customFoods);
  const items = [];
  const ignored = [];
  for (const seg of splitSegments(text)) {
    const r = parseSegment(seg, foods);
    items.push(...r.items);
    ignored.push(...r.ignored);
  }
  return { items, ignored: [...new Set(ignored)] };
}
