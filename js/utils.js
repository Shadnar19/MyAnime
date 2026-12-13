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

// Pide a app.js que cambie de vista ('inicio' | 'mis' | 'acceso' | 'publica')
export function navegar(vista) {
  document.dispatchEvent(new CustomEvent('navegar', { detail: vista }));
}

// Avisa de que la lista guardada ha cambiado (para repintar pantallas)
export function avisarCambioLista() {
  document.dispatchEvent(new CustomEvent('lista-cambiada'));
}

// Fecha de hoy en formato AAAA-MM-DD (hora local)
export const hoy = () => new Date().toLocaleDateString('sv-SE');

// "2026-12-12" -> "12 dic 2026"
export function fechaCorta(f) {
  if (!f) return '';
  return new Date(f + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Total de episodios de un anime (columna propia o, si falta, el "12 ep." del texto extra)
export function totalEpisodios(a) {
  if (a.episodios) return Number(a.episodios);
  const m = /(\d+)\s*ep/.exec(a.extra || '');
  return m ? Number(m[1]) : null;
}

// Minúsculas y sin tildes, para buscar "pokemon" y encontrar "Pokémon"
export const normalizarTexto = (s) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Descarga un archivo generado en el navegador
export function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
