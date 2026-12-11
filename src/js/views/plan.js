import { state, commit } from '../store.js';
import { TYPES, planForDate, defaultSchedule, typeBadge, parseExerciseLines } from '../schedule.js';
import { esc, todayStr, addDays, fmtDate, toast, HARI_SENIN, ask } from '../utils.js';

let edit = null; // salinan jadwal yang sedang diedit
let dirty = false;

const clone = (o) => JSON.parse(JSON.stringify(o));

export function render(root) {
  if (!edit) { edit = clone(state.schedule); dirty = false; }
  const days = edit.mode === 'weekly' ? edit.weekly : edit.cycle;
  const t = todayStr();

  const preview = [];
  for (let i = 0; i < 14; i++) {
    const d = addDays(t, i);
    const p = planForDate(edit, d);
    preview.push(`<div class="cal-day ${i === 0 ? 'today' : ''} ${p?.type === 'rest' ? 'rest' : ''}">
      <div class="muted small">${fmtDate(d)}</div>
      <div>${p ? typeBadge(p.type) : ''}</div>
      <div class="small">${p ? esc(p.name) : '-'}</div>
    </div>`);
  }

  root.innerHTML = `
    <section class="card">
      <h3>Pola jadwal</h3>
      <div class="seg">
        <button class="${edit.mode === 'cycle' ? 'on' : ''}" data-mode="cycle">🔁 Siklus berputar</button>
        <button class="${edit.mode === 'weekly' ? 'on' : ''}" data-mode="weekly">🗓️ Per hari (Senin–Minggu)</button>
      </div>
      <p class="muted small">${edit.mode === 'cycle'
        ? 'Hari-hari di bawah berulang terus mulai tanggal mulai (mis. Upper → Lower → Istirahat → Upper …), tidak terikat nama hari.'
        : 'Setiap hari dalam seminggu punya latihannya sendiri.'}</p>
      <div class="form-grid">
        ${edit.mode === 'cycle' ? `<label>Tanggal mulai siklus<input type="date" data-k="startDate" value="${esc(edit.startDate)}"></label>` : ''}
        <label>Jam latihan<input type="time" data-k="time" value="${esc(edit.time)}"></label>
      </div>
    </section>

    <section class="card">
      <h3>${edit.mode === 'cycle' ? `Hari dalam siklus (${days.length} hari)` : 'Latihan per hari'}</h3>
      <p class="muted small">Tulis satu gerakan per baris, format <code>Nama Gerakan 4x8</code> (set × reps).</p>
      <div class="days">
        ${days.map((d, i) => `
          <div class="day-card" data-i="${i}" style="--c:${(TYPES[d.type] || TYPES.other).color}">
            <div class="row between">
              <b>${edit.mode === 'cycle' ? `Hari ${i + 1}` : HARI_SENIN[i]}</b>
              ${edit.mode === 'cycle' && days.length > 1 ? `<button class="icon-btn" data-rmday="${i}" title="Hapus hari">✕</button>` : ''}
            </div>
            <div class="form-grid tight">
              <label>Nama<input data-f="name" value="${esc(d.name)}"></label>
              <label>Jenis<select data-f="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${d.type === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
            </div>
            <textarea data-f="exercises" rows="${Math.max(3, parseExerciseLines(d.exercises).length + 1)}" placeholder="${d.type === 'rest' ? 'Kosongkan untuk hari istirahat' : 'Bench Press 4x8'}">${esc(d.exercises)}</textarea>
          </div>`).join('')}
      </div>
      ${edit.mode === 'cycle' ? '<button class="btn ghost small" data-act="addday">+ Tambah hari ke siklus</button>' : ''}
      <div class="row gap">
        <button class="btn primary" data-act="save" ${dirty ? '' : 'disabled'}>💾 Simpan jadwal</button>
        <button class="btn ghost" data-act="undo" ${dirty ? '' : 'disabled'}>Batalkan perubahan</button>
        <button class="btn ghost" data-act="default">Kembalikan default</button>
      </div>
    </section>

    <button class="fab ${dirty ? 'show' : ''}" data-act="fabsave">💾 Simpan jadwal</button>

    <section class="card">
      <h3>Pratinjau 14 hari</h3>
      <div class="cal">${preview.join('')}</div>
    </section>
  `;

  const markDirty = () => {
    dirty = true;
    root.querySelector('[data-act=save]').disabled = false;
    root.querySelector('[data-act=undo]').disabled = false;
    root.querySelector('[data-act=fabsave]').classList.add('show');
  };

  root.querySelectorAll('[data-mode]').forEach((b) =>
    b.addEventListener('click', () => { edit.mode = b.dataset.mode; dirty = true; render(root); })
  );
  root.querySelectorAll('[data-k]').forEach((el) =>
    el.addEventListener('change', () => { edit[el.dataset.k] = el.value; dirty = true; render(root); })
  );
  root.querySelectorAll('.day-card [data-f]').forEach((el) => {
    const i = +el.closest('.day-card').dataset.i;
    const ev = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      days[i][el.dataset.f] = el.value;
      markDirty();
      if (el.tagName === 'SELECT') render(root);
    });
    if (el.dataset.f === 'name') el.addEventListener('change', () => render(root)); // perbarui pratinjau
  });
  root.querySelectorAll('[data-rmday]').forEach((b) =>
    b.addEventListener('click', () => { days.splice(+b.dataset.rmday, 1); dirty = true; render(root); })
  );
  root.querySelector('[data-act=addday]')?.addEventListener('click', () => {
    days.push({ name: 'Hari baru', type: 'other', exercises: '' });
    dirty = true;
    render(root);
  });
  const save = () => {
    state.schedule = clone(edit);
    edit = null;
    commit();
    toast('Jadwal tersimpan');
  };
  root.querySelector('[data-act=save]').addEventListener('click', save);
  root.querySelector('[data-act=fabsave]').addEventListener('click', save);
  root.querySelector('[data-act=undo]').addEventListener('click', () => { edit = null; render(root); });
  root.querySelector('[data-act=default]').addEventListener('click', async () => {
    if (!(await ask('Ganti jadwal yang sedang diedit dengan jadwal default (Upper / Lower / Istirahat, jam 17:00)?'))) return;
    edit = defaultSchedule();
    dirty = true;
    render(root);
  });
}

/** Dipanggil saat data diganti (import/reset) supaya editor memuat ulang. */
export function resetEditor() { edit = null; }
