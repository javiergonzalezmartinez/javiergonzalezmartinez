// El motor dibujado: un turbofán cortado por la mitad, con el aire en movimiento.
// pon({ vuela, calor, roto }): si está volando, cuánto se ha desgastado (0 a 1) y si se ha roto.
window.DIBUJO = function (svg) {
  const T = '#0b2230', Y = 185, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Una etapa de álabes, arriba y abajo del eje.
  const etapa = (x, ri, re, w, c) => [-1, 1].map(s => `<path d="M${x} ${Y + s * ri}l${w} 0l${-1.5} ${s * (re - ri)}l${-(w - 4)} 0Z" fill="${c}"/>`).join('');
  const nube = (x, y, e, o) => `<g class="nube" data-x="${x}" data-y="${y}" data-e="${e}" opacity="${o}" fill="#fff"><ellipse cx="0" cy="0" rx="74" ry="17"/><circle cx="-22" cy="-13" r="20"/><circle cx="12" cy="-20" r="27"/><circle cx="42" cy="-8" r="16"/></g>`;
  svg.setAttribute('viewBox', '0 0 760 370');
  svg.innerHTML = `<defs>
    <linearGradient id="d-chapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#eef3f6"/><stop offset=".72" stop-color="#c3d0d9"/><stop offset="1" stop-color="#8299a8"/></linearGradient>
    <linearGradient id="d-labio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#90a5b2"/><stop offset=".55" stop-color="#e8eff3"/><stop offset="1" stop-color="#6f8796"/></linearGradient>
    <linearGradient id="d-hueco" x1="0" x2="1"><stop offset="0" stop-color="#0d2533"/><stop offset=".6" stop-color="#1d3d4f"/><stop offset="1" stop-color="#31566a"/></linearGradient>
    <linearGradient id="d-calor" x1="0" x2="1"><stop offset="0" stop-color="#ffb347" stop-opacity="0"/><stop offset=".38" stop-color="#ff9a3d"/><stop offset=".6" stop-color="#ff4d14"/><stop offset="1" stop-color="#a81208"/></linearGradient>
    <radialGradient id="d-llama"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd14d"/><stop offset="1" stop-color="#ff7a1a"/></radialGradient>
    <clipPath id="d-corte"><path d="M100 102C170 82 330 78 440 94C530 108 590 126 626 140V230C590 244 530 262 440 276C330 292 170 288 100 268Z"/></clipPath>
  </defs>
  ${nube(90, 40, 1, .7)}${nube(560, 318, 1.25, .6)}${nube(330, 352, .8, .5)}${nube(700, 70, .7, .55)}
  <g id="d-todo">
  <path d="M262 0H1600V60C1200 20 700 8 480 58L350 54C330 34 300 16 262 0Z" fill="#dfe8ed" stroke="${T}" stroke-width="2.5"/>
  <path d="M330 36H500L536 92H318Z" fill="#a9bbc6" stroke="${T}" stroke-width="2.5"/>
  <path d="M94 72C150 34 320 26 440 52C540 74 604 104 632 128V242C604 266 540 296 440 318C320 344 150 336 94 298C76 296 68 276 70 256V114C68 94 76 74 94 72Z" fill="url(#d-chapa)" stroke="${T}" stroke-width="3"/>
  <path d="M470 60V98M470 272V310" stroke="#7f96a4" stroke-width="2"/>
  <path d="M100 102C170 82 330 78 440 94C530 108 590 126 626 140V230C590 244 530 262 440 276C330 292 170 288 100 268Z" fill="url(#d-hueco)" stroke="${T}" stroke-width="2.5"/>
  <g clip-path="url(#d-corte)"><g id="d-frio" stroke="#9fdcff" stroke-width="2" stroke-linecap="round"></g>
  <path d="M184 92l10 0l6 190l-10 0Z" fill="#55788b" opacity=".8"/></g>
  <path d="M232 133C300 114 352 124 404 132C470 140 540 140 612 150V220C540 230 470 230 404 238C352 246 300 256 232 237Z" fill="#3b5a6b" stroke="${T}" stroke-width="2.5"/>
  <path d="M240 144C300 130 352 140 404 144C470 150 540 150 612 158V212C540 220 470 220 404 226C352 230 300 240 240 226Z" fill="#14303f"/>
  <path id="d-brasa" d="M240 144C300 130 352 140 404 144C470 150 540 150 612 158L652 166V204L612 212C540 220 470 220 404 226C352 230 300 240 240 226Z" fill="url(#d-calor)" opacity=".2"/>
  <g stroke="${T}" stroke-width=".8">${Array.from({ length: 9 }, (_, i) => etapa(248 + i * 14, 9, 41 - i * 2.4, 10, i % 2 ? '#8ea6b4' : '#dbe5eb')).join('')}${Array.from({ length: 7 }, (_, i) => etapa(468 + i * 17, 9, 22 + i * 1.6, 12, i % 2 ? '#c98f6c' : '#ffe2cb')).join('')}</g>
  <g id="d-llamas" stroke="${T}" stroke-width="1.5"><rect x="384" y="148" width="74" height="24" rx="12" fill="url(#d-llama)"/><rect x="384" y="198" width="74" height="24" rx="12" fill="url(#d-llama)"/></g>
  <rect x="140" y="${Y - 7}" width="470" height="14" fill="#b6c6d0" stroke="${T}" stroke-width="1.5"/>
  <path d="M606 152L700 ${Y}L606 218Z" fill="url(#d-chapa)" stroke="${T}" stroke-width="2.5"/>
  <g id="d-caliente" stroke="#ff8a3d" stroke-width="3.5" stroke-linecap="round"></g>
  <path d="M116 100h42v170h-42Z" fill="#0d2533"/>
  <g id="d-aspas" stroke="${T}" stroke-width="1"></g>
  <path d="M120 146C94 151 74 170 70 ${Y}C74 200 94 219 120 224Z" fill="url(#d-chapa)" stroke="${T}" stroke-width="2.5"/>
  <path id="d-espiral" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <path d="M94 72C78 74 68 92 70 114C74 104 84 100 100 102C130 94 130 60 94 72ZM94 298C78 296 68 278 70 256C74 266 84 270 100 268C130 276 130 310 94 298Z" fill="url(#d-labio)" stroke="${T}" stroke-width="2.5"/>
  </g><g id="d-humo"></g>`;
  const $ = s => svg.querySelector(s), nuevo = (g, n, tag, at = {}) => Array.from({ length: n }, () => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); g.append(e); return e; });
  const aspas = nuevo($('#d-aspas'), 18, 'path'), frio = nuevo($('#d-frio'), 26, 'path'), cal = nuevo($('#d-caliente'), 12, 'path'), humo = nuevo($('#d-humo'), 14, 'circle', { fill: '#3c4a52' });
  const nubes = [...svg.querySelectorAll('.nube')].map(e => ({ e, x: +e.dataset.x, y: +e.dataset.y, k: +e.dataset.e }));
  const az = (i, k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 9999; return v - Math.floor(v); };
  let e = { vuela: false, calor: 0, roto: false }, giro = 0, aire = 0, vel = .25, tRoto = 0, raf = 0, antes = 0, visto = true;

  function pinta() {
    aspas.forEach((p, i) => {
      const a = (i / 18 * 2 * Math.PI + giro) % (2 * Math.PI);
      if (a > Math.PI) { p.style.display = 'none'; return; }
      const c = Math.cos(a), h = Math.max(2, 27 * Math.sin(a)), y = Y - 84 * c;
      p.style.display = ''; p.setAttribute('d', `M118 ${y - h / 2 - 4}C130 ${y - h / 2} 142 ${y - h / 2 + 5} 156 ${y - h / 2 + 7}V${y + h / 2 + 7}C142 ${y + h / 2 + 5} 130 ${y + h / 2} 118 ${y + h / 2 - 4}Z`);
      const l = Math.round(205 + 45 * Math.sin(a)); p.setAttribute('fill', `rgb(${l - 14},${l - 4},${l})`);
    });
    const s = Math.sin(giro * 1.0), c = Math.cos(giro * 1.0);
    $('#d-espiral').setAttribute('d', c > -.2 ? `M84 ${Y + s * 6}Q98 ${Y + s * 26} 110 ${Y + s * 14}` : '');
    frio.forEach((p, i) => { const u = (az(i, 1) + aire * (.8 + .4 * az(i, 2))) % 1, x = 165 + u * 450, s = i % 2 ? 1 : -1, r = 58 + az(i, 3) * 32 - u * 14; p.setAttribute('d', `M${x} ${Y + s * r}h${8 + 20 * vel}`); p.setAttribute('opacity', (.15 + .6 * Math.sin(Math.PI * u)) * (e.roto ? .25 : 1)); });
    cal.forEach((p, i) => { const u = (az(i, 4) + aire * (1.2 + .5 * az(i, 5))) % 1, s = i % 2 ? 1 : -1, r = 15 + az(i, 6) * 16; p.setAttribute('d', `M${622 + u * 110} ${Y + s * (r + u * 8)}h${6 + 16 * vel}`); p.setAttribute('opacity', e.roto ? 0 : (1 - u) * (.3 + .6 * e.calor)); });
    humo.forEach((p, i) => {
      if (!e.roto) { p.setAttribute('opacity', 0); return; }
      const u = quieto ? az(i, 7) : ((tRoto * .00045 + az(i, 7)) % 1); p.setAttribute('cx', 470 + 190 * u + 60 * az(i, 8)); p.setAttribute('cy', 150 - 120 * u * (0.5 + az(i, 9))); p.setAttribute('r', 12 + 34 * u); p.setAttribute('opacity', .75 * (1 - u));
    });
    nubes.forEach(n => n.e.setAttribute('transform', `translate(${n.x} ${n.y}) scale(${n.k})`));
    const t = e.roto || e.calor < .45 || !e.vuela ? 0 : (e.calor - .45) * 3.2;
    $('#d-todo').setAttribute('transform', t && !quieto ? `translate(${Math.sin(aire * 900) * t} ${Math.cos(aire * 1100) * t})` : '');
    $('#d-brasa').setAttribute('opacity', e.roto ? .95 : .2 + .8 * e.calor); $('#d-llamas').setAttribute('opacity', e.roto ? .15 : 1);
  }
  function paso(t) {
    const d = Math.min(50, t - antes); antes = t;
    vel += ((e.roto ? 0 : e.vuela ? 1 : .22) - vel) * Math.min(1, d * .003);
    giro += d * .011 * vel; aire += d * .0009 * vel; if (e.roto) tRoto += d;
    nubes.forEach(n => { n.x += d * .05 * vel * n.k; if (n.x > 900) n.x = -140; });
    pinta(); raf = visto ? requestAnimationFrame(paso) : 0;
  }
  const arranca = () => { if (!quieto && !raf && visto) { antes = performance.now(); raf = requestAnimationFrame(paso); } };
  const mira = new IntersectionObserver(q => { visto = q[0].isIntersecting; arranca(); }); mira.observe(svg);
  pinta();
  return { pon(n) { if (n.roto && !e.roto) tRoto = 0; e = { ...e, ...n }; if (quieto) pinta(); } };
};
