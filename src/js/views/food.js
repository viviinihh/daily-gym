import { state, commit } from '../store.js';
import { parseMeal } from '../parser.js';
import { BASE_FOODS, allFoods } from '../foods.js';
import { esc, uid, todayStr, addDays, fmtDate, toast, sumMacros, r0, fmtNum, ask } from '../utils.js';

const LABELS = ['Sarapan', 'Makan Siang', 'Makan Malam', 'Camilan', 'Pre-workout', 'Post-workout'];

let selDate = null;
let label = null;
let text = '';
let lastParse = { items: [], ignored: [] };
let customDraft = null;
let dbQuery = '';

function defaultLabel() {
  const h = new Date().getHours();
  if (h < 10) return 'Sarapan';
  if (h < 15) return 'Makan Siang';
  if (h < 17) return 'Camilan';
  if (h < 19) return 'Post-workout';
  return 'Makan Malam';
}

function previewHTML() {
  const { items, ignored } = lastParse;
  if (!items.length) {
    return `<p class="muted small">Contoh: <i>2 piring nasi, ayam goreng 1 potong, tempe 2, es teh manis</i> · <i>dada ayam 150g + brokoli</i> · <i>kue lapis 150 kkal</i></p>`;
  }
  const tot = sumMacros(items);
  return `
    <table class="tbl food-tbl">
      <tr><th>Makanan</th><th>Jumlah</th><th class="num">kkal</th><th class="num">P</th><th class="num">K</th><th class="num">L</th></tr>
      ${items.map((i) => i.matched ? `
        <tr>
          <td>${esc(i.name)}${i.manual ? ' <span class="tag">manual</span>' : ''}</td>
          <td class="muted small">${esc(i.label)}${i.grams ? ` <span class="nowrap">≈${i.grams} g</span>` : ''}</td>
          <td class="num"><b>${r0(i.kcal)}</b></td><td class="num">${r0(i.p)}</td><td class="num">${r0(i.c)}</td><td class="num">${r0(i.f)}</td>
        </tr>` : `
        <tr class="unknown">
          <td colspan="6">❓ <b>${esc(i.name)}</b> tidak dikenali —
            tulis kalorinya langsung (mis. <i>${esc(i.raw || i.name)} 200 kkal</i>) atau
            <button class="link" data-addcustom="${esc(i.name)}">tambah ke Makanan Saya</button></td>
        </tr>`).join('')}
      <tr class="total"><td colspan="2">Total</td><td class="num">${r0(tot.kcal)}</td><td class="num">${r0(tot.p)}</td><td class="num">${r0(tot.c)}</td><td class="num">${r0(tot.f)}</td></tr>
    </table>
    ${ignored.length ? `<p class="muted small">Kata yang diabaikan: ${ignored.map(esc).join(', ')}</p>` : ''}
    <p class="muted small">P = protein, K = karbohidrat, L = lemak (gram). Angka adalah perkiraan.</p>`;
}

function weekChart(target) {
  const t = todayStr();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(t, -i);
    const k = sumMacros(state.meals.filter((m) => m.date === d).flatMap((m) => m.items)).kcal;
    days.push({ d, k });
  }
  const max = Math.max(target, ...days.map((x) => x.k)) * 1.12 || 1;
  return `<div class="chart">
    <div class="plot">
      <div class="target-line" style="bottom:${(target / max) * 100}%"><span>target ${fmtNum(target)}</span></div>
      ${days.map(({ d, k }) => `
        <div class="col" title="${fmtDate(d)}: ${r0(k)} kkal">
          <div class="val">${k ? r0(k) : ''}</div>
          <div class="b ${k > target ? 'over' : ''}" style="height:${(k / max) * 100}%"></div>
        </div>`).join('')}
    </div>
    <div class="lbls">${days.map(({ d }) => `<span class="${d === t ? 'on' : ''}">${fmtDate(d).split(' ')[0]}</span>`).join('')}</div>
  </div>`;
}

export function render(root) {
  if (!selDate) selDate = todayStr();
  if (!label) label = defaultLabel();
  const target = Number(state.settings.kcalTarget) || 2000;
  const meals = state.meals.filter((m) => m.date === selDate).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const tot = sumMacros(meals.flatMap((m) => m.items));
  const pct = Math.min(100, (tot.kcal / target) * 100);

  const q = dbQuery.trim().toLowerCase();
  const dbList = q
    ? allFoods(state.customFoods).filter((f) => f.name.toLowerCase().includes(q) || f.aliases.some((a) => a.includes(q))).slice(0, 30)
    : [];

  root.innerHTML = `
    <section class="card">
      <div class="row between">
        <div class="row gap">
          <button class="icon-btn" data-day="-1">‹</button>
          <input type="date" id="seldate" value="${selDate}">
          <button class="icon-btn" data-day="1">›</button>
        </div>
        ${selDate !== todayStr() ? '<button class="btn small ghost" data-act="today">Hari ini</button>' : ''}
      </div>
      <div class="big">${fmtNum(tot.kcal)} <span class="muted">/ ${fmtNum(target)} kkal</span></div>
      <div class="bar"><div style="width:${pct}%" class="${tot.kcal > target ? 'over' : ''}"></div></div>
      <div class="macros">
        <div><b>${r0(tot.p)} g</b><span>Protein${state.settings.proteinTarget ? ` / ${state.settings.proteinTarget}` : ''}</span></div>
        <div><b>${r0(tot.c)} g</b><span>Karbo</span></div>
        <div><b>${r0(tot.f)} g</b><span>Lemak</span></div>
        <div><b>${fmtNum(target - tot.kcal)}</b><span>Sisa kkal</span></div>
      </div>
    </section>

    <section class="card">
      <h3>Tulis apa yang Anda makan</h3>
      <div class="chips">${LABELS.map((l) => `<button class="chip ${l === label ? 'on' : ''}" data-label="${l}">${l}</button>`).join('')}</div>
      <textarea id="foodtext" rows="3" placeholder="mis. nasi 1 piring, ayam bakar, tempe goreng 2, sayur asem, es teh manis">${esc(text)}</textarea>
      <div id="preview">${previewHTML()}</div>
      <div class="row gap">
        <button class="btn primary" data-act="save" ${lastParse.items.some((i) => i.matched) ? '' : 'disabled'}>💾 Simpan ke ${esc(label)}</button>
        <button class="btn ghost" data-act="cleartext">Bersihkan</button>
      </div>
    </section>

    <section class="card">
      <h3>Makanan ${selDate === todayStr() ? 'hari ini' : fmtDate(selDate)}</h3>
      ${meals.length ? meals.map((m) => {
        const s = sumMacros(m.items);
        return `<div class="meal">
          <div class="row between">
            <b>${esc(m.label)}</b>
            <span><b>${r0(s.kcal)}</b> kkal <button class="icon-btn" data-rmmeal="${m.id}" title="Hapus">✕</button></span>
          </div>
          <div class="muted small">${m.items.filter((i) => i.matched).map((i) => `${esc(i.name)} (${esc(i.label)}) ${r0(i.kcal)}`).join(' · ')}</div>
          <div class="muted small">P ${r0(s.p)} g · K ${r0(s.c)} g · L ${r0(s.f)} g</div>
        </div>`;
      }).join('') : '<p class="muted">Belum ada makanan tercatat.</p>'}
    </section>

    <section class="card">
      <h3>7 hari terakhir</h3>
      ${weekChart(target)}
    </section>

    <section class="card" id="custom">
      <h3>Makanan Saya</h3>
      <p class="muted small">Tambahkan makanan yang belum dikenal (mis. menu kantin langganan, produk kemasan dari label gizinya). Isi nilai <b>per porsi</b>.</p>
      ${customDraft ? `
        <div class="form-grid">
          <label>Nama makanan<input data-c="name" value="${esc(customDraft.name)}" placeholder="mis. Nasi pecel Bu Sri"></label>
          <label>Nama lain (pisahkan koma)<input data-c="aliases" value="${esc(customDraft.aliases)}" placeholder="pecel bu sri"></label>
          <label>Label porsi<input data-c="portionLabel" value="${esc(customDraft.portionLabel)}" placeholder="1 bungkus"></label>
          <label>Berat 1 porsi (g)<input type="number" data-c="grams" value="${esc(customDraft.grams)}"></label>
          <label>Kalori / porsi<input type="number" data-c="kcal" value="${esc(customDraft.kcal)}"></label>
          <label>Protein (g)<input type="number" step="0.1" data-c="p" value="${esc(customDraft.p)}"></label>
          <label>Karbo (g)<input type="number" step="0.1" data-c="c" value="${esc(customDraft.c)}"></label>
          <label>Lemak (g)<input type="number" step="0.1" data-c="f" value="${esc(customDraft.f)}"></label>
        </div>
        <div class="row gap"><button class="btn primary small" data-act="savecustom">Simpan makanan</button><button class="btn ghost small" data-act="cancelcustom">Batal</button></div>
      ` : '<button class="btn small" data-act="newcustom">+ Makanan baru</button>'}
      ${state.customFoods.length ? `<table class="tbl">
        <tr><th>Nama</th><th>Porsi</th><th class="num">kkal</th><th></th></tr>
        ${state.customFoods.map((c) => `<tr><td>${esc(c.name)}</td><td class="muted small">${esc(c.portionLabel)} (${esc(c.grams)} g)</td><td class="num">${r0(c.kcal)}</td><td><button class="icon-btn" data-rmcustom="${c.id}">✕</button></td></tr>`).join('')}
      </table>` : ''}
    </section>

    <section class="card">
      <h3>Cari di database (${BASE_FOODS.length + state.customFoods.length} makanan)</h3>
      <input id="dbq" placeholder="ketik mis. tempe, susu, sate…" value="${esc(dbQuery)}">
      <div id="dbres">${dbResults(dbList, q)}</div>
    </section>
  `;

  // ── events
  const ta = root.querySelector('#foodtext');
  let timer;
  ta.addEventListener('input', () => {
    text = ta.value;
    clearTimeout(timer);
    timer = setTimeout(() => {
      lastParse = parseMeal(text, state.customFoods);
      root.querySelector('#preview').innerHTML = previewHTML();
      bindPreview(root);
      root.querySelector('[data-act=save]').disabled = !lastParse.items.some((i) => i.matched);
    }, 250);
  });
  bindPreview(root);

  root.querySelectorAll('[data-label]').forEach((b) => b.addEventListener('click', () => { label = b.dataset.label; render(root); }));
  root.querySelector('#seldate').addEventListener('change', (e) => { if (e.target.value) { selDate = e.target.value; render(root); } });
  root.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => { selDate = addDays(selDate, +b.dataset.day); render(root); }));
  root.querySelector('[data-act=today]')?.addEventListener('click', () => { selDate = todayStr(); render(root); });
  root.querySelector('[data-act=cleartext]').addEventListener('click', () => { text = ''; lastParse = { items: [], ignored: [] }; render(root); });

  root.querySelector('[data-act=save]').addEventListener('click', async () => {
    lastParse = parseMeal(text, state.customFoods);
    const items = lastParse.items.filter((i) => i.matched);
    if (!items.length) return toast('Belum ada makanan yang dikenali');
    const unknown = lastParse.items.filter((i) => !i.matched);
    if (unknown.length && !(await ask(`${unknown.map((u) => u.name).join(', ')} tidak dikenali dan tidak akan dihitung. Tetap simpan?`))) return;
    state.meals.push({
      id: uid(), createdAt: Date.now(), date: selDate, label, text: text.trim(),
      items: items.map((i) => ({ name: i.name, label: i.label, grams: i.grams, kcal: r0(i.kcal), p: Math.round(i.p * 10) / 10, c: Math.round(i.c * 10) / 10, f: Math.round(i.f * 10) / 10, matched: true, manual: !!i.manual })),
    });
    text = '';
    lastParse = { items: [], ignored: [] };
    commit();
    toast(`Tersimpan: ${r0(sumMacros(items).kcal)} kkal`);
  });

  root.querySelectorAll('[data-rmmeal]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await ask('Hapus catatan makan ini?', { danger: true }))) return;
    state.meals = state.meals.filter((m) => m.id !== b.dataset.rmmeal);
    commit();
  }));

  // makanan custom
  root.querySelector('[data-act=newcustom]')?.addEventListener('click', () => { customDraft = blankCustom(); render(root); });
  root.querySelector('[data-act=cancelcustom]')?.addEventListener('click', () => { customDraft = null; render(root); });
  root.querySelectorAll('[data-c]').forEach((el) => el.addEventListener('input', () => (customDraft[el.dataset.c] = el.value)));
  root.querySelector('[data-act=savecustom]')?.addEventListener('click', () => {
    const d = customDraft;
    if (!d.name.trim() || d.kcal === '') return toast('Isi nama dan kalori per porsi');
    state.customFoods.push({
      id: 'c_' + uid(),
      name: d.name.trim(),
      aliases: String(d.aliases || '').split(',').map((s) => s.trim()).filter(Boolean),
      portionLabel: d.portionLabel.trim() || '1 porsi',
      grams: Number(d.grams) || 100,
      kcal: Number(d.kcal) || 0, p: Number(d.p) || 0, c: Number(d.c) || 0, f: Number(d.f) || 0,
    });
    customDraft = null;
    if (text) lastParse = parseMeal(text, state.customFoods);
    commit();
    toast('Makanan ditambahkan');
  });
  root.querySelectorAll('[data-rmcustom]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await ask('Hapus makanan ini dari daftar?', { danger: true }))) return;
    state.customFoods = state.customFoods.filter((c) => c.id !== b.dataset.rmcustom);
    if (text) lastParse = parseMeal(text, state.customFoods);
    commit();
  }));

  // pencarian database
  const dbq = root.querySelector('#dbq');
  dbq.addEventListener('input', () => {
    dbQuery = dbq.value;
    const qq = dbQuery.trim().toLowerCase();
    const list = qq ? allFoods(state.customFoods).filter((f) => f.name.toLowerCase().includes(qq) || f.aliases.some((a) => a.includes(qq))).slice(0, 30) : [];
    root.querySelector('#dbres').innerHTML = dbResults(list, qq);
  });
}

function dbResults(list, q) {
  if (!q) return '<p class="muted small">Ketik untuk melihat nama yang dikenali beserta kalori per porsinya.</p>';
  if (!list.length) return '<p class="muted small">Tidak ditemukan — tambahkan lewat "Makanan Saya".</p>';
  return `<table class="tbl">
    <tr><th>Makanan</th><th>Porsi</th><th class="num">kkal/porsi</th><th class="num">kkal/100g</th></tr>
    ${list.map((f) => `<tr><td>${esc(f.name)}${f.custom ? ' <span class="tag">saya</span>' : ''}<div class="muted small">${esc(f.aliases.slice(0, 4).join(', '))}</div></td>
      <td class="muted small">${esc(f.portionLabel)} (${r0(f.portion)} g)</td>
      <td class="num"><b>${r0((f.kcal * f.portion) / 100)}</b></td><td class="num">${r0(f.kcal)}</td></tr>`).join('')}
  </table>`;
}

const blankCustom = (name = '') => ({ name, aliases: '', portionLabel: '1 porsi', grams: 100, kcal: '', p: '', c: '', f: '' });

function bindPreview(root) {
  root.querySelectorAll('[data-addcustom]').forEach((b) => b.addEventListener('click', () => {
    customDraft = blankCustom(b.dataset.addcustom);
    render(root);
    root.querySelector('#custom')?.scrollIntoView({ behavior: 'smooth' });
  }));
}
