// Qué fábrica está abierta. Se recuerda en el navegador y, si no deja, en la dirección.
const M = {}; export const memo = { lee(k) { try { return localStorage.getItem(k) ?? M[k] ?? null; } catch { return M[k] ?? null; } }, pon(k, v) { M[k] = v; try { localStorage.setItem(k, v); } catch { try { localStorage.removeItem(k); } catch { /* sin permiso */ } } }, borra(k) { delete M[k]; try { localStorage.removeItem(k); } catch { /* */ } } };
const OK = ['coches', 'yogur', 'farma', 'aero', 'electro', 'bateria', 'azulejo', 'mia'];
export const elegida = () => { if (/#planta=[zj]/.test(location.hash)) return 'aero'; // la planta que llega en el enlace se abre en el diseñador, sobre una de ejemplo
  const h = /f=(\w+)/.exec(location.hash)?.[1] || /^gemelo:(\w+)/.exec(window.name)?.[1], v = h || memo.lee('gemelo-cual'); return OK.includes(v) ? v : 'coches'; };
export const elige = id => { memo.pon('gemelo-cual', id); try { window.name = 'gemelo:' + id; } catch { /* */ } try { history.replaceState(null, '', '#f=' + id); } catch { /* */ } };
