// El idioma de la página: español por defecto y se recuerda en el navegador.
// Se carga en el <head> para que el HTML salga ya en el idioma guardado: los dos
// idiomas están escritos en la página (<span lang="es">/<span lang="en">) y el CSS
// enseña el que diga <html lang>. Aquí solo se cambia ese atributo.
(function () {
  const CLAVE = 'idioma';
  const raiz = document.documentElement;
  const cual = () => (raiz.lang === 'en' ? 'en' : 'es');
  const ATRIBUTOS = ['aria', 'title', 'placeholder'];

  let guardado = null;
  try { guardado = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento, español */ }
  if (guardado === 'en' || guardado === 'es') raiz.lang = guardado;

  // Los aria-label y los placeholder no caben en un <span>: van en data-es-… y data-en-…
  function atributos() {
    const l = cual();
    for (const a of ATRIBUTOS) {
      const nombre = a === 'aria' ? 'aria-label' : a;
      document.querySelectorAll(`[data-es-${a}],[data-en-${a}]`).forEach(el => {
        const v = el.getAttribute(`data-${l}-${a}`);
        if (v) el.setAttribute(nombre, v);
      });
    }
  }

  function pinta() {
    const b = document.getElementById('idioma');
    const en = cual() === 'en';
    if (b) {
      b.textContent = en ? 'Español' : 'English';
      b.lang = '';
      b.setAttribute('aria-label', en ? 'Ver esta página en español' : 'View this page in English');
    }
    atributos();
  }

  function pon(l) {
    raiz.lang = l === 'en' ? 'en' : 'es';
    try { localStorage.setItem(CLAVE, raiz.lang); } catch { /* si no se puede guardar, no se recuerda */ }
    pinta();
    document.dispatchEvent(new CustomEvent('idioma', { detail: raiz.lang }));
  }

  window.IDIOMA = { cual, pon };

  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('idioma');
    if (b) b.addEventListener('click', () => pon(cual() === 'en' ? 'es' : 'en'));
    pinta();
    document.dispatchEvent(new CustomEvent('idioma', { detail: raiz.lang }));
  });
})();
