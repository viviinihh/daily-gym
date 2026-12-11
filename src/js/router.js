export const app = { tab: 'today', prefillPlan: false };

let renderFn = () => {};
export const setRenderer = (f) => (renderFn = f);
export const rerender = () => renderFn();

export function go(tab, opts = {}) {
  app.tab = tab;
  Object.assign(app, opts);
  try { sessionStorage.setItem('gymlog:tab', tab); } catch (_) {}
  renderFn();
  window.scrollTo({ top: 0 });
}
