/**
 * Database makanan (perkiraan, nilai per 100 gram/ml bagian yang dimakan).
 * Format: [nama, alias[], kkal, protein, karbo, lemak, gram per porsi, label porsi, satuan khusus {satuan: gram}]
 * Angka adalah estimasi umum (referensi TKPI & label gizi umum) — cukup untuk tracking harian, bukan untuk kebutuhan medis.
 */
const RAW = [
  // ── Makanan pokok
  ['Nasi putih', ['nasi putih', 'nasi', 'rice'], 130, 2.7, 28, 0.3, 150, '1 piring', { piring: 150, centong: 75, mangkok: 150, porsi: 150 }],
  ['Nasi merah', ['nasi merah', 'brown rice'], 110, 2.6, 23, 0.9, 150, '1 piring', { piring: 150, centong: 75, mangkok: 150 }],
  ['Nasi goreng', ['nasi goreng', 'nasgor'], 170, 5, 25, 6, 250, '1 piring', {}],
  ['Nasi uduk', ['nasi uduk', 'nasi lemak'], 180, 3.5, 30, 5, 150, '1 piring', { piring: 150, centong: 75 }],
  ['Lontong / ketupat', ['lontong', 'ketupat'], 105, 2, 23, 0.2, 100, '1 buah', { buah: 100, potong: 50 }],
  ['Kentang rebus', ['kentang rebus', 'kentang', 'potato'], 87, 1.9, 20, 0.1, 150, '1 buah', {}],
  ['Ubi rebus', ['ubi rebus', 'ubi', 'ubi jalar', 'sweet potato'], 86, 1.6, 20, 0.1, 130, '1 buah', {}],
  ['Singkong rebus', ['singkong rebus', 'singkong', 'ketela'], 160, 1.4, 38, 0.3, 100, '1 potong', {}],
  ['Jagung rebus', ['jagung rebus', 'jagung', 'corn'], 96, 3.4, 21, 1.5, 100, '1 tongkol', { tongkol: 100 }],
  ['Roti tawar', ['roti tawar', 'roti putih', 'roti', 'bread'], 265, 9, 49, 3.2, 30, '1 lembar', { lembar: 30, potong: 30 }],
  ['Roti gandum', ['roti gandum', 'whole wheat', 'roti whole wheat'], 250, 12, 43, 3.5, 30, '1 lembar', { lembar: 30, potong: 30 }],
  ['Oatmeal (kering)', ['oatmeal', 'oat', 'oats', 'havermut'], 380, 13, 67, 7, 40, '1 porsi (40 g)', { sdm: 10, mangkok: 40, gelas: 80 }],
  ['Sereal / corn flakes', ['sereal', 'cereal', 'corn flakes', 'cornflakes'], 375, 7, 84, 0.9, 30, '1 mangkok', { mangkok: 30 }],
  ['Granola', ['granola'], 470, 10, 64, 20, 50, '1 mangkok', { mangkok: 50, sdm: 10 }],
  ['Mie instan', ['mie instan', 'indomie', 'indomie goreng', 'mie goreng instan', 'mi instan', 'mie rebus', 'sarimi', 'mie sedaap'], 450, 9, 60, 19, 85, '1 bungkus', { bungkus: 85 }],
  ['Mie goreng', ['mie goreng', 'mi goreng', 'mie'], 180, 5, 25, 7, 250, '1 piring', {}],
  ['Mie ayam', ['mie ayam', 'mi ayam'], 130, 6, 18, 4, 350, '1 mangkok', {}],
  ['Bihun goreng', ['bihun goreng', 'bihun'], 180, 3, 30, 5, 200, '1 piring', {}],
  ['Kwetiau goreng', ['kwetiau goreng', 'kwetiau', 'kwetiaw'], 180, 6, 25, 7, 300, '1 piring', {}],
  ['Spaghetti / pasta', ['spaghetti', 'spageti', 'pasta', 'carbonara', 'bolognese'], 160, 6, 25, 4, 250, '1 piring', {}],
  ['Bubur ayam', ['bubur ayam', 'bubur'], 75, 3.5, 11, 2, 350, '1 mangkok', {}],

  // ── Lauk hewani
  ['Ayam goreng', ['ayam goreng', 'ayam', 'paha ayam', 'chicken'], 260, 25, 3, 16, 100, '1 potong', {}],
  ['Ayam goreng tepung', ['ayam goreng tepung', 'ayam krispi', 'ayam crispy', 'fried chicken', 'kfc', 'ayam geprek', 'geprek'], 280, 20, 10, 18, 130, '1 potong', {}],
  ['Ayam bakar', ['ayam bakar', 'ayam panggang'], 200, 27, 3, 9, 100, '1 potong', {}],
  ['Dada ayam (rebus/panggang)', ['dada ayam', 'dada ayam rebus', 'dada ayam panggang', 'chicken breast', 'fillet ayam', 'ayam rebus'], 165, 31, 0, 3.6, 100, '1 potong (100 g)', {}],
  ['Opor ayam', ['opor ayam', 'opor', 'gulai ayam'], 180, 15, 3, 12, 120, '1 potong + kuah', {}],
  ['Sate ayam', ['sate ayam', 'sate', 'satay'], 225, 20, 6, 13, 250, '10 tusuk', { tusuk: 25 }],
  ['Rendang sapi', ['rendang', 'rendang sapi'], 195, 20, 5, 11, 60, '1 potong', {}],
  ['Daging sapi masak', ['daging sapi', 'daging', 'sapi', 'beef', 'empal'], 250, 26, 0, 15, 50, '1 potong', {}],
  ['Steak sapi', ['steak', 'beef steak', 'sirloin', 'tenderloin'], 270, 25, 0, 19, 200, '1 porsi', {}],
  ['Telur rebus', ['telur rebus', 'telor rebus', 'telur', 'telor', 'egg', 'boiled egg'], 155, 13, 1.1, 11, 55, '1 butir', { butir: 55, buah: 55 }],
  ['Telur ceplok', ['telur ceplok', 'telor ceplok', 'telur mata sapi', 'telur goreng', 'telor goreng', 'fried egg'], 196, 13.6, 0.8, 15, 50, '1 butir', { butir: 50, buah: 50 }],
  ['Telur dadar', ['telur dadar', 'telor dadar', 'omelet', 'omelette', 'scrambled egg', 'orak arik'], 190, 11, 2, 15, 60, '1 butir', { butir: 60, buah: 60 }],
  ['Putih telur', ['putih telur', 'egg white'], 52, 11, 0.7, 0.2, 33, '1 butir', { butir: 33, buah: 33 }],
  ['Ikan goreng (lele/nila)', ['ikan goreng', 'lele', 'lele goreng', 'nila', 'nila goreng', 'ikan', 'gurame'], 220, 21, 3, 14, 100, '1 ekor', { ekor: 100, potong: 100 }],
  ['Ikan bakar', ['ikan bakar', 'ikan panggang', 'ikan kukus'], 150, 25, 0, 5, 150, '1 ekor', { ekor: 150, potong: 100 }],
  ['Ikan tongkol', ['tongkol', 'ikan tongkol', 'pindang', 'tongkol balado'], 150, 23, 2, 5, 80, '1 potong', {}],
  ['Salmon', ['salmon'], 208, 20, 0, 13, 100, '1 potong', {}],
  ['Tuna kaleng (air)', ['tuna', 'tuna kaleng'], 116, 26, 0, 1, 120, '1 kaleng', { kaleng: 120 }],
  ['Udang', ['udang', 'shrimp', 'prawn'], 99, 24, 0.2, 0.3, 100, '1 porsi', { ekor: 15 }],
  ['Sosis', ['sosis', 'sausage'], 290, 12, 4, 25, 40, '1 buah', {}],
  ['Nugget ayam', ['nugget', 'nuget', 'chicken nugget'], 290, 14, 17, 18, 20, '1 buah', {}],
  ['Bakso (1 porsi kuah)', ['bakso', 'baso'], 85, 5, 9, 3, 350, '1 mangkok', { mangkok: 350 }],
  ['Pentol / bakso butir', ['pentol', 'bakso butir', 'butir bakso', 'bakso sapi'], 200, 12, 14, 10, 15, '1 butir', { butir: 15, buah: 15 }],

  // ── Lauk nabati
  ['Tempe goreng', ['tempe goreng', 'tempe', 'tempeh'], 335, 20, 10, 24, 25, '1 potong', {}],
  ['Tempe bacem', ['tempe bacem', 'bacem'], 220, 14, 15, 12, 30, '1 potong', {}],
  ['Tahu goreng', ['tahu goreng', 'tahu'], 270, 17, 9, 20, 40, '1 potong', {}],
  ['Tahu kukus/rebus', ['tahu kukus', 'tahu rebus', 'tahu putih', 'tofu'], 76, 8, 1.9, 4.8, 50, '1 potong', {}],
  ['Tahu isi', ['tahu isi', 'tahu berontak'], 220, 7, 18, 14, 60, '1 buah', {}],
  ['Edamame', ['edamame'], 121, 12, 9, 5, 100, '1 porsi', { genggam: 50 }],

  // ── Sayur & hidangan
  ['Sayur bening / bayam', ['sayur bening', 'sayur bayam', 'bayam', 'sayur'], 25, 1.5, 4, 0.3, 200, '1 mangkok', {}],
  ['Sayur asem', ['sayur asem', 'sayur asam'], 30, 1, 6, 0.5, 200, '1 mangkok', {}],
  ['Sayur lodeh', ['sayur lodeh', 'lodeh'], 90, 2, 6, 7, 200, '1 mangkok', {}],
  ['Sayur sop', ['sop', 'sup', 'sayur sop', 'sop sayur', 'sop ayam'], 45, 3, 5, 1.5, 250, '1 mangkok', {}],
  ['Tumis kangkung', ['tumis kangkung', 'kangkung', 'cah kangkung', 'tumis sayur', 'tumisan'], 70, 2.5, 4, 5, 100, '1 porsi', {}],
  ['Capcay', ['capcay', 'cap cay'], 60, 3, 5, 3, 250, '1 piring', {}],
  ['Brokoli rebus', ['brokoli', 'broccoli'], 35, 2.4, 7, 0.4, 100, '1 porsi', {}],
  ['Salad sayur (tanpa dressing)', ['salad', 'selada', 'lalapan', 'timun', 'mentimun'], 20, 1, 4, 0.2, 100, '1 porsi', {}],
  ['Gado-gado', ['gado gado', 'gado-gado', 'karedok'], 135, 6, 10, 8, 300, '1 piring', {}],
  ['Pecel', ['pecel', 'nasi pecel sayur'], 120, 5, 12, 6, 250, '1 porsi', {}],
  ['Ketoprak', ['ketoprak'], 130, 5, 18, 5, 350, '1 piring', {}],
  ['Soto ayam', ['soto', 'soto ayam'], 60, 5, 4, 2.5, 350, '1 mangkok', {}],
  ['Rawon', ['rawon'], 75, 6, 3, 4.5, 350, '1 mangkok', {}],
  ['Siomay', ['siomay', 'siomai'], 150, 8, 18, 5, 250, '1 porsi', {}],
  ['Batagor', ['batagor'], 230, 8, 20, 13, 200, '1 porsi', {}],
  ['Dimsum', ['dimsum', 'dim sum', 'hakau', 'siomay ayam'], 200, 10, 20, 9, 25, '1 buah', {}],
  ['Pempek', ['pempek', 'empek empek', 'empek-empek'], 200, 8, 30, 5, 80, '1 buah', {}],
  ['Kacang hijau (bubur)', ['bubur kacang hijau', 'burjo', 'kacang hijau'], 110, 4, 20, 1.5, 250, '1 mangkok', {}],
  ['Sambal', ['sambal'], 70, 1.5, 8, 4, 15, '1 sdm', { sdm: 15, sdt: 5 }],
  ['Kecap manis', ['kecap', 'kecap manis'], 250, 3, 58, 0, 18, '1 sdm', { sdm: 18, sdt: 6 }],
  ['Kerupuk', ['kerupuk', 'krupuk', 'kerupuk udang', 'emping'], 450, 4, 60, 22, 10, '1 buah', {}],

  // ── Gorengan & jajanan
  ['Bakwan / bala-bala', ['bakwan', 'bala bala', 'bala-bala', 'gorengan', 'ote ote'], 280, 5, 28, 17, 50, '1 buah', {}],
  ['Pisang goreng', ['pisang goreng', 'gedang goreng'], 250, 2, 35, 11, 80, '1 buah', {}],
  ['Martabak manis', ['martabak manis', 'terang bulan'], 330, 6, 45, 14, 75, '1 potong', {}],
  ['Martabak telur', ['martabak telur', 'martabak'], 260, 10, 20, 16, 70, '1 potong', {}],
  ['Biskuit', ['biskuit', 'biscuit', 'cookies', 'kukis', 'roma', 'oreo'], 480, 7, 68, 20, 10, '1 keping', {}],
  ['Cokelat batang', ['cokelat', 'coklat', 'chocolate', 'silverqueen'], 535, 7.7, 59, 30, 40, '1 batang', { batang: 40, potong: 10 }],
  ['Kentang goreng', ['kentang goreng', 'french fries', 'fries'], 312, 3.4, 41, 15, 115, '1 porsi', {}],
  ['Burger', ['burger', 'hamburger', 'cheeseburger'], 250, 13, 25, 11, 200, '1 buah', {}],
  ['Pizza', ['pizza'], 266, 11, 33, 10, 110, '1 potong', {}],
  ['Sushi', ['sushi', 'maki', 'nigiri'], 145, 6, 28, 0.6, 30, '1 potong', {}],
  ['Protein bar', ['protein bar'], 350, 30, 35, 10, 60, '1 batang', { batang: 60 }],

  // ── Buah
  ['Pisang', ['pisang', 'banana'], 89, 1.1, 23, 0.3, 100, '1 buah', {}],
  ['Apel', ['apel', 'apple'], 52, 0.3, 14, 0.2, 180, '1 buah', {}],
  ['Jeruk', ['jeruk', 'orange'], 47, 0.9, 12, 0.1, 130, '1 buah', {}],
  ['Pepaya', ['pepaya', 'papaya'], 43, 0.5, 11, 0.3, 150, '1 potong', {}],
  ['Semangka', ['semangka', 'watermelon'], 30, 0.6, 8, 0.2, 200, '1 potong', {}],
  ['Melon', ['melon'], 34, 0.8, 8, 0.2, 200, '1 potong', {}],
  ['Mangga', ['mangga', 'mango'], 60, 0.8, 15, 0.4, 200, '1 buah', {}],
  ['Alpukat', ['alpukat', 'avocado', 'apokat'], 160, 2, 9, 15, 150, '1 buah', {}],
  ['Anggur', ['anggur', 'grape', 'grapes'], 69, 0.7, 18, 0.2, 5, '1 butir', { butir: 5, buah: 5 }],
  ['Kurma', ['kurma', 'dates'], 280, 2.5, 75, 0.4, 8, '1 buah', {}],
  ['Buah naga', ['buah naga', 'dragon fruit'], 60, 1.2, 13, 0, 200, '1/2 buah', {}],

  // ── Susu, protein & lemak
  ['Susu full cream', ['susu full cream', 'susu sapi', 'susu', 'milk', 'susu ultra'], 61, 3.2, 4.8, 3.3, 250, '1 gelas', {}],
  ['Susu low fat', ['susu low fat', 'susu rendah lemak', 'susu skim', 'skim'], 42, 3.4, 5, 1, 250, '1 gelas', {}],
  ['Susu kedelai', ['susu kedelai', 'soy milk', 'soya'], 54, 3.3, 6, 1.8, 250, '1 gelas', {}],
  ['Susu kental manis', ['susu kental manis', 'skm', 'kental manis'], 320, 8, 55, 8.7, 20, '1 sdm', { sdm: 20, sdt: 7, sachet: 40, bungkus: 40 }],
  ['Yogurt plain', ['yogurt', 'yoghurt'], 61, 3.5, 4.7, 3.3, 150, '1 cup', { cup: 150, cangkir: 150 }],
  ['Greek yogurt', ['greek yogurt', 'greek yoghurt'], 97, 9, 4, 5, 150, '1 cup', { cup: 150, cangkir: 150 }],
  ['Keju', ['keju', 'cheese', 'keju slice'], 400, 25, 1.3, 33, 20, '1 lembar', { lembar: 20 }],
  ['Whey protein', ['whey', 'whey protein', 'protein shake', 'susu protein'], 400, 80, 8, 6, 30, '1 scoop', { scoop: 30 }],
  ['Kacang tanah', ['kacang tanah', 'kacang', 'peanut'], 567, 26, 16, 49, 30, '1 genggam', { sdm: 15, genggam: 30 }],
  ['Almond', ['almond'], 579, 21, 22, 50, 30, '1 genggam', { butir: 1.2, buah: 1.2, genggam: 30 }],
  ['Selai kacang', ['selai kacang', 'peanut butter', 'skippy'], 588, 25, 20, 50, 16, '1 sdm', { sdm: 16, sdt: 5 }],
  ['Madu', ['madu', 'honey'], 304, 0.3, 82, 0, 21, '1 sdm', { sdm: 21, sdt: 7 }],
  ['Gula pasir', ['gula', 'gula pasir', 'sugar'], 387, 0, 100, 0, 12, '1 sdm', { sdm: 12, sdt: 4 }],
  ['Minyak goreng', ['minyak', 'minyak goreng', 'minyak zaitun', 'olive oil'], 884, 0, 0, 100, 13, '1 sdm', { sdm: 13, sdt: 4.5 }],
  ['Mentega', ['mentega', 'butter', 'margarin', 'blue band'], 717, 0.9, 0.1, 81, 14, '1 sdm', { sdm: 14, sdt: 5 }],

  // ── Minuman
  ['Air putih', ['air putih', 'air mineral', 'air', 'water'], 0, 0, 0, 0, 250, '1 gelas', {}],
  ['Teh tawar', ['teh tawar', 'teh tanpa gula', 'ocha', 'green tea'], 1, 0, 0.2, 0, 250, '1 gelas', {}],
  ['Teh manis', ['teh manis', 'es teh', 'es teh manis', 'teh', 'tea'], 40, 0, 10, 0, 250, '1 gelas', {}],
  ['Teh botol', ['teh botol', 'teh kotak', 'frestea', 'sosro'], 36, 0, 9, 0, 250, '1 botol', { botol: 250, kotak: 250 }],
  ['Kopi hitam', ['kopi hitam', 'kopi tanpa gula', 'americano', 'espresso', 'kopi'], 2, 0.3, 0, 0, 200, '1 gelas', {}],
  ['Kopi susu gula aren', ['kopi susu', 'es kopi susu', 'kopi susu gula aren', 'es kopi', 'kopi kekinian'], 80, 1.8, 12, 2.5, 250, '1 gelas', { cup: 250 }],
  ['Latte / cappuccino', ['latte', 'cappuccino', 'kapucino', 'cafe latte'], 50, 2.7, 4.5, 2.5, 300, '1 gelas', { cup: 300 }],
  ['Kopi sachet (3in1)', ['kopi sachet', 'kopi 3in1', 'good day', 'kapal api', 'torabika'], 450, 4, 75, 15, 20, '1 sachet', { sachet: 20, bungkus: 20 }],
  ['Es jeruk', ['es jeruk', 'jus jeruk', 'orange juice'], 45, 0.3, 11, 0, 250, '1 gelas', {}],
  ['Jus alpukat', ['jus alpukat', 'jus avocado'], 120, 1.5, 16, 6, 300, '1 gelas', {}],
  ['Jus buah (tanpa gula)', ['jus', 'jus buah', 'smoothie'], 45, 0.5, 11, 0.1, 250, '1 gelas', {}],
  ['Minuman soda', ['soda', 'coca cola', 'coca-cola', 'coke', 'sprite', 'fanta', 'cola'], 42, 0, 10.6, 0, 330, '1 kaleng', { kaleng: 330, botol: 390 }],
  ['Boba / milk tea', ['boba', 'bubble tea', 'milk tea', 'thai tea', 'chatime'], 90, 1, 17, 2.5, 500, '1 gelas', { cup: 500 }],
  ['Minuman isotonik', ['pocari', 'pocari sweat', 'isotonik', 'mizone'], 25, 0, 6.2, 0, 500, '1 botol', { botol: 500 }],
];

export const BASE_FOODS = RAW.map(([name, aliases, kcal, p, c, f, portion, portionLabel, units], i) => ({
  id: 'f' + i,
  name,
  aliases,
  kcal,
  p,
  c,
  f,
  portion,
  portionLabel,
  units: units || {},
  custom: false,
}));

/** Makanan buatan pengguna disimpan "per porsi" → diubah ke per 100 g supaya sama dengan database. */
export function customToFood(cf) {
  const grams = Number(cf.grams) > 0 ? Number(cf.grams) : 100;
  const k = 100 / grams;
  const aliases = [cf.name, ...(cf.aliases || [])].map((a) => String(a).toLowerCase().trim()).filter(Boolean);
  return {
    id: cf.id,
    name: cf.name,
    aliases,
    kcal: (Number(cf.kcal) || 0) * k,
    p: (Number(cf.p) || 0) * k,
    c: (Number(cf.c) || 0) * k,
    f: (Number(cf.f) || 0) * k,
    portion: grams,
    portionLabel: cf.portionLabel || '1 porsi',
    units: {},
    custom: true,
  };
}

export function allFoods(customFoods = []) {
  return [...customFoods.map(customToFood), ...BASE_FOODS];
}
