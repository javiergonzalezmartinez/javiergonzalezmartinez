// La línea de la portada: cuatro máquinas en serie, con sitio para ocho piezas delante de cada una.
// Un segundo en pantalla es un minuto de fábrica. De la línea sale lo que da la máquina más lenta.
{
  const INICIO = [70, 40, 60, 50];
  const TOPE = 8;
  const MAXIMO = 90;
  const NOMBRES = {
    es: ['Corte', 'Soldadura', 'Pintura', 'Montaje'],
    en: ['Cutting', 'Welding', 'Painting', 'Assembly'],
  };
  const puestos = [...document.querySelectorAll('.puesto')];
  const parte = document.getElementById('mensaje');
  const total = document.getElementById('total');
  let ritmo, cola, avance, ultimo;

  const idioma = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
  const salida = r => Math.min(...r);
  const cuellos = r => r.map((v, i) => (v === salida(r) ? i : -1)).filter(i => i >= 0);

  function lista(ids) {
    const n = ids.map(i => NOMBRES[idioma()][i]);
    const y = idioma() === 'en' ? ' and ' : ' y ';
    return n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + y + n.at(-1);
  }

  function mensaje() {
    const en = idioma() === 'en';
    const ahora = salida(ritmo);
    const c = cuellos(ritmo);
    if (!ultimo) {
      return en
        ? `${lista(c)} sets the pace: parts pile up in front of it and the rest wait. Which machine would you speed up?`
        : `Manda ${lista(c)}: las piezas se amontonan delante y las demás esperan. ¿Qué máquina mejorarías tú?`;
    }
    const nombre = NOMBRES[idioma()][ultimo.i];
    if (ahora === ultimo.antes) {
      return en
        ? `You sped up ${nombre} and still get ${ahora}. The limit is ${lista(c)}.`
        : `Has mejorado ${nombre} y siguen saliendo ${ahora}. El límite está en ${lista(c)}.`;
    }
    return en
      ? `That one counted: from ${ultimo.antes} to ${ahora}. Now the limit is ${lista(c)}.`
      : `Esa sí contaba: de ${ultimo.antes} a ${ahora}. Ahora el límite está en ${lista(c)}.`;
  }

  function textos() {
    const en = idioma() === 'en';
    total.textContent = salida(ritmo) + (en ? ' parts/h' : ' piezas/h');
    parte.textContent = mensaje();
    puestos.forEach((p, i) => {
      p.querySelector('.ritmo').textContent = ritmo[i] + (en ? ' parts/h' : ' piezas/h');
      const b = p.querySelector('button');
      b.disabled = ritmo[i] >= MAXIMO;
      b.setAttribute('aria-label', (en ? 'Speed up ' : 'Mejorar ') + NOMBRES[idioma()][i] + (en ? ' by 10 parts per hour' : ' en 10 piezas por hora'));
      p.classList.toggle('manda', cuellos(ritmo).includes(i));
    });
  }

  function dibuja() {
    puestos.forEach((p, i) => {
      const anda = avance[i] < 1 && (i === 0 || cola[i] > 0);
      p.classList.toggle('anda', anda);
      p.classList.toggle('espera', !anda);
      p.querySelectorAll('.cola i').forEach((c, k) => c.classList.toggle('si', i === 0 ? k < 4 : k < cola[i]));
    });
  }

  // De la última máquina a la primera, para que el hueco que deja una lo aproveche la anterior.
  function paso(minutos) {
    for (let i = 3; i >= 0; i--) {
      if (i > 0 && cola[i] === 0) continue;
      avance[i] = Math.min(1, avance[i] + (minutos * ritmo[i]) / 60);
      if (avance[i] < 1 || (i < 3 && cola[i + 1] >= TOPE)) continue;
      avance[i] = 0;
      if (i > 0) cola[i]--;
      if (i < 3) cola[i + 1]++;
    }
  }

  function empieza() {
    ritmo = [...INICIO];
    cola = [0, TOPE, 1, 1];
    avance = [0.2, 0.5, 0.3, 0.6];
    ultimo = null;
    textos();
    dibuja();
  }

  puestos.forEach((p, i) => p.querySelector('button').addEventListener('click', () => {
    ultimo = { i, antes: salida(ritmo) };
    ritmo[i] += 10;
    textos();
  }));
  document.getElementById('otra').addEventListener('click', empieza);

  const boton = document.getElementById('idioma');
  function pon(l) {
    document.documentElement.lang = l;
    document.title = l === 'en' ? 'Javier González Martínez, industrial operations' : 'Javier González Martínez, operaciones industriales';
    boton.textContent = l === 'en' ? 'Español' : 'English';
    boton.lang = '';
    textos();
  }
  boton.addEventListener('click', () => {
    const l = idioma() === 'en' ? 'es' : 'en';
    try { localStorage.setItem('idioma', l); } catch { /* sin almacenamiento, no se recuerda */ }
    pon(l);
  });

  empieza();
  let guardado = null;
  try { guardado = localStorage.getItem('idioma'); } catch { /* da igual */ }
  pon(guardado || ((navigator.language || 'es').startsWith('es') ? 'es' : 'en'));

  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(() => {
    if (document.hidden || quieto.matches) return;
    paso(0.1);
    dibuja();
  }, 100);
}
