// Lee CSV y XLSX en el propio navegador, sin bibliotecas. De un libro coge la primera hoja con datos.
(function (raiz) {
  function csv(texto) {
    texto = texto.replace(/^\uFEFF/, '');
    const l1 = texto.split(/\r?\n/, 1)[0], sep = [';', '\t', ','].map(s => [s, l1.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const filas = []; let f = [], c = '', dentro = false;
    for (let i = 0; i < texto.length; i++) {
      const k = texto[i];
      if (dentro) { if (k === '"') { if (texto[i + 1] === '"') { c += '"'; i++; } else dentro = false; } else c += k; }
      else if (k === '"' && !c) dentro = true;
      else if (k === sep) { f.push(c); c = ''; }
      else if (k === '\n') { f.push(c.replace(/\r$/, '')); filas.push(f); f = []; c = ''; }
      else c += k;
    }
    if (c || f.length) { f.push(c.replace(/\r$/, '')); filas.push(f); }
    return filas.filter(x => x.some(y => y.trim()));
  }
  async function infla(b) {
    const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function zip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf);
    let p = buf.byteLength - 22; const suelo = Math.max(0, p - 65536);
    while (p >= suelo && v.getUint32(p, true) !== 0x06054b50) p--;
    if (p < suelo) throw new Error('No parece un fichero de Excel (.xlsx).');
    const n = v.getUint16(p + 10, true), dic = {}; let q = v.getUint32(p + 16, true);
    for (let i = 0; i < n; i++) {
      if (v.getUint32(q, true) !== 0x02014b50) throw new Error('El fichero de Excel está dañado.');
      const met = v.getUint16(q + 10, true), tam = v.getUint32(q + 20, true), ln = v.getUint16(q + 28, true), le = v.getUint16(q + 30, true), lc = v.getUint16(q + 32, true), loc = v.getUint32(q + 42, true);
      dic[new TextDecoder().decode(u.subarray(q + 46, q + 46 + ln))] = { met, tam, loc };
      q += 46 + ln + le + lc;
    }
    return async nombre => {
      const e = dic[nombre]; if (!e) return null;
      const ini = e.loc + 30 + v.getUint16(e.loc + 26, true) + v.getUint16(e.loc + 28, true), b = u.subarray(ini, ini + e.tam);
      return new TextDecoder().decode(e.met === 0 ? b : await infla(b));
    };
  }
  const texto = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const juntaT = x => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m => texto(m[1])).join('');
  async function xlsx(buf) {
    const lee = await zip(buf), libro = await lee('xl/workbook.xml'), rel = await lee('xl/_rels/workbook.xml.rels');
    if (!libro || !rel) throw new Error('No encuentro ninguna hoja en ese fichero.');
    const at = (t, a) => (t.match(new RegExp(`\\s${a}="([^"]*)"`)) || [])[1];
    const rels = Object.fromEntries([...rel.matchAll(/<Relationship\s[^>]*>/g)].map(m => [at(m[0], 'Id'), at(m[0], 'Target')]));
    const comunes = [...((await lee('xl/sharedStrings.xml')) || '').matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m => juntaT(m[1]));
    for (const h of libro.matchAll(/<(?:\w+:)?sheet\s[^>]*>/g)) {
      const t = rels[at(h[0], 'r:id')]; if (!t) continue;
      const xml = await lee(t.startsWith('/') ? t.slice(1) : 'xl/' + t); if (!xml) continue;
      const filas = [];
      for (const r of xml.matchAll(/<(?:\w+:)?row[\s>][\s\S]*?<\/(?:\w+:)?row>/g)) {
        const f = [];
        for (const c of r[0].matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
          const ref = at(c[1] || '', 'r'), tipo = at(c[1] || '', 't'), val = ((c[2] || '').match(/<(?:\w+:)?v>([\s\S]*?)<\/(?:\w+:)?v>/) || [])[1];
          const col = ref ? [...ref.replace(/\d/g, '')].reduce((a, k) => a * 26 + k.charCodeAt(0) - 64, 0) - 1 : f.length;
          while (f.length < col) f.push('');
          f[col] = tipo === 's' ? comunes[+val] ?? '' : tipo === 'inlineStr' ? juntaT(c[2] || '') : val === undefined ? '' : tipo === 'str' ? texto(val) : tipo === 'b' ? (val === '1' ? 'sí' : 'no') : tipo === 'e' ? '' : +val;
        }
        if (f.some(x => x !== '')) filas.push(f);
      }
      if (filas.length > 1) return filas;
    }
    throw new Error('Todas las hojas están vacías.');
  }
  const api = { csv, xlsx };
  if (typeof module !== 'undefined') module.exports = api; else raiz.LECTOR = api;
})(this);
