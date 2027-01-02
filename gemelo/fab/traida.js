// La planta que llega en el enlace desde line-sim, que la saca del histórico de producción de cada cual.
// Aquí la unidad es el lote: el histórico no dice cuántas piezas lleva. Lo que el histórico no sabe (precios, energía, averías) se supone y se dice.
export const LINESIM = 'https://javiergonzalezmartinez.github.io/line-sim/plant3d.html#historico';
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const hayPlanta = h => /#planta=([zj][\w-]+)/.exec(h)?.[1] || null;
export async function abrePaquete(s) {
  if (s.length > 200000) throw new Error('El enlace es demasiado largo'); let u = un64(s.slice(1)); if (s[0] === 'z') u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const x = JSON.parse(new TextDecoder().decode(u)); if (x?.v !== 1 || !Array.isArray(x.s) || !Array.isArray(x.p)) throw new Error('No es una planta'); return x;
}
const TIPO = [[/mezcl|granul|mix|amas/i, 'mezcla'], [/horno|oven|e-?coat|cataf|secad|dry/i, 'horno1'], [/prens|estamp|press|stamp/i, 'prensa'], [/sold|weld|robot|palet/i, 'robot'], [/envas|fill|llen|bottl|pack|embal|blist/i, 'envasa'], [/labor|calidad|quality|\bqc\b|\bqa\b|microb|revisi|review/i, 'labo'], [/medi|geomet|metrol|inspec/i, 'medir'], [/prueba|test/i, 'armario'], [/mont|assembl|ensam/i, 'banco'], [/mecaniz|cnc|fresa/i, 'cnc'], [/torn|lathe/i, 'torno'], [/sierra|corte|saw|cut/i, 'sierra'], [/tanque|tank|fermen/i, 'tanque'], [/pesa|dispens/i, 'cabina']];
const nu = (x, d = 0) => { x = +x; return isFinite(x) ? x : d; }, r3 = x => +x.toPrecision(3), sin = s => String(s ?? '').replace(/[<>&"'`]/g, '').slice(0, 40);
// Devuelve { D, notas }: una fábrica para normaliza() y lo que se ha supuesto
export function deLineSim(x) {
  const notas = [], maq = [], MAX = 14;
  for (const s of x.s.slice(0, 60)) {
    const h = nu(s.h); if (s.k === 'p') { maq.push({ s, h: Math.max(.001, h * nu(s.x, 1)) }); } else if (s.k === 'w') { if (maq.length) maq.at(-1).paso = (maq.at(-1).paso || 0) + h; } else if (s.k === 'h') { notas.push(`«${sin(s.n)}» solo retiene al ${Math.round(nu(s.r) * 100)} % de los lotes. Aquí no se puede poner y lo he dejado fuera.`); }
  }
  if (maq.length < 2) throw new Error('Hacen falta al menos dos pasos con máquina');
  const lotes = Math.max(.01, nu(x.t, 1)), carga = m => lotes * m.h / (Math.max(1, nu(m.s.m, 1)) * Math.max(1, nu(m.s.o, 168)));
  if (maq.length > MAX) { const fuera = [...maq].sort((a, b) => carga(a) - carga(b)).slice(0, maq.length - MAX); for (const m of fuera) { const i = maq.indexOf(m); if (i > 0) maq[i - 1].paso = (maq[i - 1].paso || 0) + m.h + (m.paso || 0); maq.splice(i, 1); } notas.push(`Caben ${MAX} puestos. He quitado los ${fuera.length} con menos trabajo y he dejado su tiempo como reposo.`); }
  const conGente = maq.filter(m => nu(m.s.o, 168) < 160), horas = conGente.length ? Math.max(...conGente.map(m => nu(m.s.o) / Math.max(1, nu(m.s.d, 5)))) : 24, turnos = Math.min(3, Math.max(1, Math.round(horas / 8)));
  if (conGente.some(m => nu(m.s.d, 5) > 5)) notas.push('Aquí se trabaja de lunes a viernes, y tu histórico tiene más días. Si no da abasto, abre los sábados en «Planta».');
  // Con horario pero sin gente, lo que se empieza antes de cerrar se acaba solo: esas horas de más se descuentan
  for (const m of maq) { const s = m.s, w = nu(s.o, 168) / Math.max(1, nu(s.d, 5)); if (nu(s.o, 168) < 160 && !nu(s.g) && w < 24) m.h *= w / Math.min(24, Math.max(w, Math.ceil(w / m.h) * m.h)); }
  const camp = Math.max(1, Math.round(nu(x.b, 1))), puestos = maq.map((m, i) => { const s = m.s, todo = nu(s.o, 168) >= 160; return { id: 'P' + (i + 1), n: sin(s.n), g: (TIPO.find(([re]) => re.test(s.n)) || [0, 'linea'])[1], num: Math.min(12, Math.max(1, Math.round(nu(s.m, 1)))), ...(m.h > 9 ? { hor: [1, r3(m.h)] } : { ciclo: r3(m.h * 3600) }), gente: todo ? 0 : nu(s.g, 1) || 1, cont: todo ? 1 : 0, cambio: r3(nu(s.c) * 60), paso: r3(m.paso || 0), mtbf: 5000, mttr: 30, merma: 0, kw: 15, inv: 200 }; });
  const pr = x.p.slice().sort((a, b) => nu(b[1]) - nu(a[1])), resto = pr.slice(6).reduce((a, p) => a + nu(p[1]), 0); if (resto) notas.push(`Caben seis productos. Lo de los otros ${pr.length - 6} se lo he sumado al que más se vende.`);
  const prods = pr.slice(0, 6).map((p, i) => { const d = r3((nu(p[1]) + (i ? 0 : resto)) / 5); return { id: 'r' + i, n: sin(p[0]) || 'Producto ' + (i + 1), fam: 'r' + i, dem: Math.max(.01, d), precio: 1000, lote: Math.max(1, camp), ruta: puestos.map(p => p.id), bom: { mp: 1 } }; });
  if (puestos.some(p => p.hor)) notas.push('Los pasos de más de nueve horas van como hornadas de un lote.');
  notas.push('Este gemelo reparte el trabajo a su manera, con personas que faltan y carretillas: el plazo no saldrá igual que el de tu histórico. Para plazos, usa line-sim.');
  notas.push('La unidad es el lote. Cada uno vale 1.000 € y su material 400 €: cámbialo por lo tuyo, porque de ahí salen todos los euros.', 'Las averías y las piezas malas ya van dentro de las horas del histórico. Por eso salen a cero. La potencia de cada máquina es supuesta.');
  if (camp < 2 && prods.length > 1 && puestos.some(p => p.cambio)) notas.push('El porcentaje de cada puesto cuenta un cambio de producto en cada lote, así que sale algo más alto que en line-sim, que solo cambia cuando toca otro producto.');
  // La gente compartida entre puestos cuenta una vez; en los demás, la que pide cada máquina
  const grupos = (Array.isArray(x.w) ? x.w : []).slice(0, 12), gente = Math.max(1, Math.ceil(grupos.reduce((a, w) => a + nu(w[1]), 0) + puestos.reduce((a, p, i) => a + (grupos[maq[i].s.z] ? 0 : p.num * p.gente), 0)));
  return { D: { n: sin(x.n) || 'Mi planta', ud: 'lote', uds: 'lotes', hu: 1, forma: 'palet', turnos, gente, tec: 1, agv: Math.min(12, Math.max(2, Math.ceil(lotes * puestos.length / 250))), wip: Math.min(100, Math.max(2, Math.ceil(lotes * nu(x.l, 3) / 7))), cob: Math.max(2, Math.min(40, r3(nu(x.l, 3) * 1.5 + 1.5))), lema: 'Sacada de tu histórico', mats: [{ id: 'mp', n: 'Materia prima', u: 'lotes', eur: 400, plazo: 7, tarde: .05 }], prods, puestos }, notas };
}
