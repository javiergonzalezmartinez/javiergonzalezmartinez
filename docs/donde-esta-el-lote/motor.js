// Genealogía de una planta farmacéutica inventada: materia prima, granel, producto terminado y cliente.
(function (raiz) {
  const MINUTOS = { papel: 12, excel: 3, mes: 2 };
  const CLIENTES = ['Hospital Norte', 'Farmacias Alba', 'Mayorista Tajo', 'Hospital Sur', 'Export. Lisboa', 'Mayorista Ebro', 'Farmacias Duna'];
  const MATERIALES = ['Principio activo', 'Lactosa', 'Estearato'];
  const MATERIALES_EN = ['Active ingredient', 'Lactose', 'Stearate'];
  function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function intento(semilla) {
    const r = azar(semilla), n = k => Math.floor(r() * k);
    const base = 2010 + n(60) * 10;
    // Tres lotes de cada material. Los códigos acaban en 0 para que una O mal escrita sea creíble.
    const mp = MATERIALES.flatMap((m, i) => [0, 1, 2].map(k => ({ id: `MP-${base + i * 300 + k * 10}`, material: m })));
    const malo = mp[3 + n(3)];
    const granel = Array.from({ length: 8 }, (_, i) => ({ id: `G-${101 + i}`, mp: [mp[n(3)].id, mp[3 + n(3)].id, mp[6 + n(3)].id], resto: null }));
    const terminado = Array.from({ length: 12 }, (_, i) => {
      const g = [granel[i < 8 ? i : n(8)].id];
      const c = [CLIENTES[n(7)]], c2 = CLIENTES[n(7)];
      if (r() < .4 && c2 !== c[0]) c.push(c2);
      return { id: `PT-${String(31 + i)}`, granel: g, clientes: c };
    });
    // Un resto del granel anterior se aprovecha en uno limpio: es el camino que se escapa.
    const sucios = granel.filter(g => g.mp.includes(malo.id)).map(g => g.id);
    const par = [];
    granel.forEach((g, i) => granel.slice(i + 1).forEach(h => { if (sucios.includes(g.id) && !sucios.includes(h.id)) par.push([g, h]); }));
    if (sucios.length < 2 || sucios.length > 4 || !par.length) return null;
    const [origen, destino] = par[n(par.length)];
    destino.resto = origen.id;
    // En la hoja de cálculo, uno de los lotes afectados está tecleado con una O en vez de un cero.
    const errata = sucios.find(id => id !== origen.id);
    return { semilla, mp, granel, terminado, clientes: CLIENTES, malo, errata };
  }
  function genera(semilla) { let c, s = semilla; while (!(c = intento(s))) s += 7919; return c; }

  function granelAfectado(c) {
    const mal = new Set(c.granel.filter(g => g.mp.includes(c.malo.id)).map(g => g.id));
    c.granel.forEach(g => { if (g.resto && mal.has(g.resto)) mal.add(g.id); });
    return mal;
  }
  function afectados(c) {
    const g = granelAfectado(c);
    const pt = new Set(c.terminado.filter(p => p.granel.some(x => g.has(x))).map(p => p.id));
    const cl = new Set(c.terminado.filter(p => pt.has(p.id)).flatMap(p => p.clientes));
    return { granel: g, terminado: pt, clientes: cl };
  }
  // idioma: 'es' por defecto, para que lo que ya había siga saliendo igual.
  function registro(c, id, metodo, idioma) {
    const g = c.granel.find(x => x.id === id);
    if (g) {
      const mp = g.mp.map(m => (metodo === 'excel' && id === c.errata && m === c.malo.id ? m.slice(0, -1) + 'O' : m));
      const nota = !g.resto ? '' : idioma === 'en' ? `Adds 40 kg of leftover from ${g.resto}.` : `Se añaden 40 kg de resto de ${g.resto}.`;
      return { tipo: 'granel', id, mp, nota };
    }
    const p = c.terminado.find(x => x.id === id);
    return { tipo: 'terminado', id, granel: p.granel, clientes: p.clientes, nota: '' };
  }
  function evalua(c, bloqueados, minutos) {
    const mal = afectados(c).terminado, b = new Set(bloqueados);
    const escapados = [...mal].filter(x => !b.has(x)), demas = [...b].filter(x => !mal.has(x));
    return { minutos, escapados, demas, clientesEnRiesgo: [...new Set(c.terminado.filter(p => escapados.includes(p.id)).flatMap(p => p.clientes))], perfecto: !escapados.length && !demas.length };
  }
  const reloj = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
  const api = { MINUTOS, MATERIALES, MATERIALES_EN, genera, afectados, registro, evalua, reloj };
  if (typeof module !== 'undefined') module.exports = api; else raiz.MOTOR = api;
})(this);
