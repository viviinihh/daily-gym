import { state, commit } from '../store.js';
import { app } from '../router.js';
import { planForDate, parseExerciseLines, typeBadge, TYPES } from '../schedule.js';
import { esc, uid, todayStr, fmtDate, toast, r0, fmtNum, ask } from '../utils.js';

const emptyRow = () => ({ name: '', sets: 3, reps: 10, kg: '' });
let draft = null;
let showAll = false;

function newDraft(date = todayStr()) {
  return { date, title: '', type: 'other', duration: '', bodyweight: '', notes: '', exercises: [emptyRow()] };
}

function fillFromPlan(d) {
  const plan = planForDate(state.schedule, d.date);
  if (!plan) return toast('Tidak ada jadwal untuk tanggal ini');
  d.title = plan.name;
  d.type = plan.type;
  const ex = parseExerciseLines(plan.exercises);
  d.exercises = ex.length
    ? ex.map((e) => ({ name: e.name, sets: e.sets || 3, reps: e.reps || 10, kg: lastWeight(e.name) }))
    : [emptyRow()];
}

/** Beban terakhir yang dipakai untuk latihan ini — memudahkan progressive overload. */
function lastWeight(name) {
  const key = name.trim().toLowerCase();
  const sorted = [...state.workouts].sort((a, b) => b.date.localeCompare(a.date));
  for (const w of sorted) {
    const e = w.exercises.find((x) => x.name.trim().toLowerCase() === key && x.kg !== '' && x.kg != null);
    if (e) return e.kg;
  }
  return '';
}

const volume = (w) => w.exercises.reduce((a, e) => a + (Number(e.sets) || 0) * (parseFloat(e.reps) || 0) * (Number(e.kg) || 0), 0);

function personalRecords() {
  const map = new Map();
  for (const w of state.workouts) {
    for (const e of w.exercises) {
      const kg = Number(e.kg);
      if (!e.name || !kg) continue;
      const key = e.name.trim().toLowerCase();
      const cur = map.get(key);
      if (!cur || kg > cur.kg || (kg === cur.kg && (parseFloat(e.reps) || 0) > (parseFloat(cur.reps) || 0))) {
        map.set(key, { name: e.name.trim(), kg, reps: e.reps, date: w.date });
      }
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function render(root) {
  if (!draft) draft = newDraft();
  if (app.prefillPlan) {
    draft = newDraft();
    fillFromPlan(draft);
    app.prefillPlan = false;
  }

  const history = [...state.workouts].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  const shown = showAll ? history : history.slice(0, 15);
  const prs = personalRecords();

  root.innerHTML = `
    <section class="card">
      <div class="row between"><h3>Catat latihan</h3><button class="btn small" data-act="fill">⤵ Isi dari jadwal</button></div>
      <div class="form-grid">
        <label>Tanggal<input type="date" name="date" value="${esc(draft.date)}"></label>
        <label>Judul<input name="title" placeholder="mis. Upper Body" value="${esc(draft.title)}"></label>
        <label>Jenis<select name="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${draft.type === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
        <label>Durasi (menit)<input type="number" inputmode="numeric" name="duration" min="0" value="${esc(draft.duration)}"></label>
        <label>Berat badan (kg)<input type="number" inputmode="decimal" step="0.1" name="bodyweight" value="${esc(draft.bodyweight)}"></label>
      </div>

      <div class="ex-head"><span>Gerakan</span><span>Set</span><span>Reps</span><span>Kg</span><span></span></div>
      <div id="ex-rows">
        ${draft.exercises.map((e, i) => `
          <div class="ex-row" data-i="${i}">
            <input data-f="name" placeholder="Nama gerakan" value="${esc(e.name)}">
            <input data-f="sets" type="number" inputmode="numeric" min="0" value="${esc(e.sets)}">
            <input data-f="reps" inputmode="numeric" value="${esc(e.reps)}">
            <input data-f="kg" type="number" inputmode="decimal" step="0.5" min="0" placeholder="-" value="${esc(e.kg)}">
            <button class="icon-btn" data-del="${i}" title="Hapus">✕</button>
          </div>`).join('')}
      </div>
      <button class="btn ghost small" data-act="add">+ Tambah gerakan</button>

      <label class="full">Catatan<textarea name="notes" rows="2" placeholder="Rasa badan, PR baru, cedera, dll.">${esc(draft.notes)}</textarea></label>
      <div class="row gap">
        <button class="btn primary" data-act="save">💾 Simpan latihan</button>
        <button class="btn ghost" data-act="clear">Kosongkan</button>
      </div>
    </section>

    <section class="card">
      <h3>Riwayat latihan <span class="muted small">(${history.length})</span></h3>
      ${history.length ? shown.map((w) => `
        <details class="hist">
          <summary>
            <span><b>${fmtDate(w.date)}</b> · ${esc(w.title || 'Latihan')} ${typeBadge(w.type)}</span>
            <span class="muted small">${w.exercises.length} gerakan${volume(w) ? ` · ${fmtNum(volume(w))} kg vol` : ''}</span>
          </summary>
          <table class="tbl">
            <tr><th>Gerakan</th><th>Set×Reps</th><th>Kg</th></tr>
            ${w.exercises.map((e) => `<tr><td>${esc(e.name)}</td><td>${esc(e.sets)}×${esc(e.reps)}</td><td>${e.kg !== '' && e.kg != null ? esc(e.kg) : '-'}</td></tr>`).join('')}
          </table>
          <div class="muted small">${[w.duration ? `⏱ ${esc(w.duration)} menit` : '', w.bodyweight ? `⚖️ ${esc(w.bodyweight)} kg` : ''].filter(Boolean).join(' · ')}</div>
          ${w.notes ? `<p class="note">${esc(w.notes)}</p>` : ''}
          <div class="row gap">
            <button class="btn small" data-dup="${w.id}">↻ Ulangi (hari ini)</button>
            <button class="btn small danger" data-rm="${w.id}">Hapus</button>
          </div>
        </details>`).join('') : '<p class="muted">Belum ada catatan. Simpan latihan pertama Anda di atas.</p>'}
      ${history.length > 15 ? `<button class="btn ghost small" data-act="more">${showAll ? 'Tampilkan lebih sedikit' : 'Tampilkan semua'}</button>` : ''}
    </section>

    ${prs.length ? `
    <section class="card">
      <h3>🏆 Rekor pribadi (beban terberat)</h3>
      <table class="tbl">
        <tr><th>Gerakan</th><th>Beban</th><th>Tanggal</th></tr>
        ${prs.map((p) => `<tr><td>${esc(p.name)}</td><td><b>${esc(p.kg)} kg</b> × ${esc(p.reps)}</td><td class="muted">${fmtDate(p.date)}</td></tr>`).join('')}
      </table>
    </section>` : ''}
  `;

  // input → draft (tanpa render ulang supaya fokus tidak hilang)
  root.querySelectorAll('.form-grid [name], textarea[name=notes]').forEach((el) =>
    el.addEventListener('input', () => (draft[el.name] = el.value))
  );
  root.querySelectorAll('.ex-row input').forEach((el) =>
    el.addEventListener('input', () => {
      const i = +el.closest('.ex-row').dataset.i;
      draft.exercises[i][el.dataset.f] = el.value;
    })
  );
  root.querySelectorAll('[data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      draft.exercises.splice(+b.dataset.del, 1);
      if (!draft.exercises.length) draft.exercises.push(emptyRow());
      render(root);
    })
  );
  root.querySelector('[data-act=add]').addEventListener('click', () => {
    draft.exercises.push(emptyRow());
    render(root);
    root.querySelector('.ex-row:last-child input')?.focus();
  });
  root.querySelector('[data-act=fill]').addEventListener('click', () => { fillFromPlan(draft); render(root); });
  root.querySelector('[data-act=clear]').addEventListener('click', () => { draft = newDraft(draft.date); render(root); });
  root.querySelector('[data-act=more]')?.addEventListener('click', () => { showAll = !showAll; render(root); });

  root.querySelector('[data-act=save]').addEventListener('click', () => {
    const exercises = draft.exercises
      .filter((e) => String(e.name).trim())
      .map((e) => ({ name: String(e.name).trim(), sets: Number(e.sets) || 0, reps: String(e.reps ?? '').trim(), kg: e.kg === '' ? '' : Number(e.kg) }));
    if (!draft.date) return toast('Isi tanggal dulu');
    if (!exercises.length && !draft.notes.trim()) return toast('Isi minimal satu gerakan atau catatan');
    state.workouts.push({
      id: uid(),
      createdAt: Date.now(),
      date: draft.date,
      title: draft.title.trim() || TYPES[draft.type]?.label || 'Latihan',
      type: draft.type,
      duration: draft.duration ? Number(draft.duration) : '',
      bodyweight: draft.bodyweight ? Number(draft.bodyweight) : '',
      notes: draft.notes.trim(),
      exercises,
    });
    draft = newDraft(draft.date);
    commit();
    toast('Latihan tersimpan 💪');
  });

  root.querySelectorAll('[data-rm]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (!(await ask('Hapus catatan latihan ini?', { danger: true }))) return;
      state.workouts = state.workouts.filter((w) => w.id !== b.dataset.rm);
      commit();
    })
  );
  root.querySelectorAll('[data-dup]').forEach((b) =>
    b.addEventListener('click', () => {
      const w = state.workouts.find((x) => x.id === b.dataset.dup);
      if (!w) return;
      draft = {
        ...newDraft(),
        title: w.title, type: w.type,
        exercises: w.exercises.map((e) => ({ ...e })),
      };
      render(root);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast('Disalin ke form — sesuaikan beban lalu simpan');
    })
  );
}
