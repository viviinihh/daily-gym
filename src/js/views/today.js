import { state } from '../store.js';
import { go } from '../router.js';
import { planForDate, parseExerciseLines, typeBadge } from '../schedule.js';
import { esc, todayStr, addDays, fmtDate, startOfWeek, sumMacros, r0, fmtNum } from '../utils.js';

export function render(root) {
  const t = todayStr();
  const s = state.schedule;
  const plan = planForDate(s, t);
  const doneToday = state.workouts.filter((w) => w.date === t);
  const meals = state.meals.filter((m) => m.date === t);
  const tot = sumMacros(meals.flatMap((m) => m.items));
  const target = Number(state.settings.kcalTarget) || 2000;
  const pTarget = Number(state.settings.proteinTarget) || 0;
  const pct = Math.min(100, (tot.kcal / target) * 100);
  const sisa = target - tot.kcal;

  const ws = startOfWeek(t);
  const weekCount = state.workouts.filter((w) => w.date >= ws && w.date <= t).length;
  const exList = plan ? parseExerciseLines(plan.exercises) : [];

  const upcoming = [];
  for (let i = 1; i <= 6; i++) {
    const d = addDays(t, i);
    const p = planForDate(s, d);
    upcoming.push(`<li><span class="muted">${fmtDate(d)}</span> ${p ? typeBadge(p.type) + ' ' + esc(p.name) : '-'}</li>`);
  }

  const isRest = plan && plan.type === 'rest';

  root.innerHTML = `
    <section class="card hero">
      <div class="row between">
        <div>
          <div class="muted small">Jadwal hari ini · ${esc(s.time || '')}</div>
          <h2>${plan ? esc(plan.name) : 'Belum ada jadwal'} ${plan ? typeBadge(plan.type) : ''}</h2>
        </div>
        ${doneToday.length ? '<span class="pill ok">✓ Sudah latihan</span>' : isRest ? '<span class="pill">😴 Recovery</span>' : '<span class="pill warn">Belum dicatat</span>'}
      </div>
      ${exList.length ? `<ul class="exlist">${exList.map((e) => `<li><span>${esc(e.name)}</span><b>${e.sets ? `${e.sets}×${esc(e.reps)}` : ''}</b></li>`).join('')}</ul>` : `<p class="muted">${isRest ? 'Hari istirahat — tidur cukup, jalan santai, dan penuhi protein.' : 'Atur latihan di tab Jadwal.'}</p>`}
      <div class="row gap">
        ${!isRest ? `<button class="btn primary" data-act="log">📝 Catat latihan ini</button>` : `<button class="btn" data-act="log">📝 Catat aktivitas</button>`}
        <button class="btn ghost" data-act="plan">Ubah jadwal</button>
      </div>
    </section>

    <section class="card">
      <div class="row between">
        <h3>Kalori hari ini</h3>
        <button class="btn small" data-act="food">+ Tambah makanan</button>
      </div>
      <div class="big">${fmtNum(tot.kcal)} <span class="muted">/ ${fmtNum(target)} kkal</span></div>
      <div class="bar"><div style="width:${pct}%" class="${tot.kcal > target ? 'over' : ''}"></div></div>
      <div class="muted small">${sisa >= 0 ? `Sisa ${fmtNum(sisa)} kkal` : `Lebih ${fmtNum(-sisa)} kkal dari target`}</div>
      <div class="macros">
        <div><b>${r0(tot.p)} g</b><span>Protein${pTarget ? ` / ${pTarget}` : ''}</span></div>
        <div><b>${r0(tot.c)} g</b><span>Karbo</span></div>
        <div><b>${r0(tot.f)} g</b><span>Lemak</span></div>
        <div><b>${meals.length}</b><span>Kali makan</span></div>
      </div>
    </section>

    <div class="grid2">
      <section class="card">
        <h3>Minggu ini</h3>
        <div class="big">${weekCount} <span class="muted">sesi latihan</span></div>
        <div class="muted small">Total semua catatan: ${state.workouts.length} sesi</div>
      </section>
      <section class="card">
        <h3>6 hari ke depan</h3>
        <ul class="upcoming">${upcoming.join('')}</ul>
      </section>
    </div>
  `;

  root.querySelector('[data-act=log]')?.addEventListener('click', () => go('workout', { prefillPlan: true }));
  root.querySelector('[data-act=plan]')?.addEventListener('click', () => go('plan'));
  root.querySelector('[data-act=food]')?.addEventListener('click', () => go('food'));
}
