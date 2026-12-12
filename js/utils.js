// =====================================================
// UTILIDADES pequeñas que usa todo el proyecto
// =====================================================

export const $ = (id) => document.getElementById(id);

// Escapa texto para meterlo de forma segura dentro de HTML
export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// Las sinopsis de AniList traen etiquetas HTML (<br>, <i>...): las convertimos a texto limpio
export function limpiarHTML(html) {
  if (!html) return '';
  const conSaltos = String(html).replace(/<br\s*\/?>/gi, '\n');
  const doc = new DOMParser().parseFromString(conSaltos, 'text/html');
  return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}

// Espera a que el usuario deje de escribir antes de lanzar la búsqueda
export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

// Aviso flotante (reemplaza a los alert())
export function toast(mensaje, tipo = 'info') {
  const cont = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + tipo;
  el.textContent = mensaje;
  cont.appendChild(el);
  setTimeout(() => {
    el.classList.add('sale');
    setTimeout(() => el.remove(), 300);
  }, 3800);
}

// Pide a app.js que cambie de vista ('inicio' | 'mis' | 'acceso')
export function navegar(vista) {
  document.dispatchEvent(new CustomEvent('navegar', { detail: vista }));
}

// Avisa de que la lista guardada ha cambiado (para repintar pantallas)
export function avisarCambioLista() {
  document.dispatchEvent(new CustomEvent('lista-cambiada'));
}
