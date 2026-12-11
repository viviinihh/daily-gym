import { state, commit, exportJSON, replaceAll, resetAll } from '../store.js';
import { resetEditor } from './plan.js';
import { esc, todayStr, toast, ask, notify } from '../utils.js';

export function render(root) {
  const s = state.settings;
  root.innerHTML = `
    <section class="card">
      <h3>Target harian</h3>
      <div class="form-grid">
        <label>Target kalori (kkal)<input type="number" data-s="kcalTarget" value="${esc(s.kcalTarget)}"></label>
        <label>Target protein (g)<input type="number" data-s="proteinTarget" value="${esc(s.proteinTarget)}"></label>
      </div>
      <p class="muted small">Patokan kasar: protein 1,6–2,2 g per kg berat badan untuk membangun otot. Target kalori sebaiknya disesuaikan dengan hasil InBody / BMR Anda.</p>
    </section>

    <section class="card">
      <h3>Backup data</h3>
      <p class="muted small">Semua data tersimpan di browser ini saja (localStorage). Rutin unduh backup, terutama sebelum ganti HP/browser atau menghapus cache.</p>
      <div class="row gap wrap">
        <button class="btn primary" data-act="export">⬇ Unduh backup (.json)</button>
        <button class="btn" data-act="copy">📋 Salin backup</button>
        <label class="btn">⬆ Pulihkan dari backup<input type="file" accept="application/json,.json" id="importfile" hidden></label>
      </div>
      <p class="muted small">Isi saat ini: ${state.workouts.length} latihan · ${state.meals.length} catatan makan · ${state.customFoods.length} makanan custom</p>
    </section>

    <section class="card">
      <h3>Zona bahaya</h3>
      <button class="btn danger" data-act="reset">Hapus semua data</button>
    </section>
  `;

  root.querySelectorAll('[data-s]').forEach((el) =>
    el.addEventListener('change', () => {
      state.settings[el.dataset.s] = Number(el.value) || 0;
      commit();
      toast('Target disimpan');
    })
  );

  root.querySelector('[data-act=export]').addEventListener('click', () => {
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gymlog-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  root.querySelector('[data-act=copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(exportJSON());
      toast('Backup disalin — tempel ke catatan/WhatsApp untuk disimpan');
    } catch (_) {
      toast('Browser menolak menyalin');
    }
  });

  root.querySelector('#importfile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !('workouts' in data || 'meals' in data)) throw new Error('Format tidak dikenali');
      if (!(await ask('Data saat ini akan diganti dengan isi backup. Lanjutkan?'))) return;
      resetEditor();
      replaceAll(data);
      toast('Backup dipulihkan');
    } catch (err) {
      notify('Gagal membaca backup: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  root.querySelector('[data-act=reset]').addEventListener('click', async () => {
    if (!(await ask('Yakin hapus SEMUA catatan latihan, makanan, dan jadwal? Tidak bisa dibatalkan.', { danger: true }))) return;
    resetEditor();
    resetAll();
    toast('Semua data dihapus');
  });
}
