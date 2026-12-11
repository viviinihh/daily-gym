import { onChange } from './store.js';
import { app, setRenderer, rerender, go } from './router.js';
import { fmtDate, todayStr } from './utils.js';
import * as today from './views/today.js';
import * as workout from './views/workout.js';
import * as plan from './views/plan.js';
import * as food from './views/food.js';
import * as settings from './views/settings.js';

const views = { today, workout, plan, food, settings };

function render() {
  const root = document.getElementById('view');
  if (!views[app.tab]) app.tab = 'today';
  views[app.tab].render(root);
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === app.tab));
  document.getElementById('today-label').textContent = fmtDate(todayStr(), true);
}

setRenderer(render);
onChange(rerender);

document.getElementById('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (b) go(b.dataset.tab);
});

try {
  const saved = sessionStorage.getItem('gymlog:tab');
  if (saved && views[saved]) app.tab = saved;
} catch (_) {}

render();
