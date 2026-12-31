// La versión del portfolio para el perfil personal enlaza las herramientas con ?modo=pro.
// Con ese parámetro se quita lo que lleva a la parte comercial (marcado con data-e2b en el HTML),
// para que la página se pueda enseñar sin rastro de ella. Sin el parámetro no se toca nada.
(function () {
  let pro = false;
  try { pro = new URLSearchParams(location.search).get('modo') === 'pro'; } catch { /* sin URL se queda todo */ }
  if (!pro) return;
  const quita = () => document.querySelectorAll('[data-e2b]').forEach(el => el.remove());
  // Al terminar de leer la página, para no dejar a medias el script de la propia herramienta.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', quita);
  else quita();
})();
