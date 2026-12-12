// =====================================================
// BUSCADOR con autocompletado (portada, nota y sinopsis al escribir)
// =====================================================
import { $, esc, debounce } from './utils.js';
import { S, clave, registrar, buscarGuardado } from './state.js';
import { ESTADOS } from './config.js';
import * as API from './api.js';
import { abrirModal } from './modal.js';

let controlador = null;

export const buscadorAbierto = () => !$('buscador').classList.contains('oculto');

export function abrirBuscador() {
  $('buscador').classList.remove('oculto');
  document.body.classList.add('sin-scroll');
  $('buscar-input').value = '';   // siempre se abre vacío
  mensaje('Escribe al menos 2 letras para buscar.');
  $('buscar-input').focus();
}

export function cerrarBuscador() {
  $('buscador').classList.add('oculto');
  $('buscar-input').value = '';
  document.body.classList.remove('sin-scroll');
  if (controlador) controlador.abort();
}

function mensaje(texto) {
  $('buscar-res').innerHTML = `<div class="res-msg">${esc(texto)}</div>`;
}

async function lanzarBusqueda(texto) {
  if (controlador) controlador.abort();
  controlador = new AbortController();
  mensaje('Buscando…');
  try {
    const lista = await API.buscar(texto, controlador.signal);
    if (!lista.length) return mensaje('No se encontró ningún anime con ese nombre.');
    $('buscar-res').innerHTML = lista.map((a) => {
      registrar(a);
      const g = buscarGuardado(a);
      return `
        <div class="res" data-k="${clave(a)}" tabindex="0">
          <img src="${esc(a.imagen)}" alt="" loading="lazy">
          <div class="res-info">
            <h4>${esc(a.titulo)}</h4>
            <div class="res-meta">
              ${a.puntuacion ? `<span class="nota">★ ${esc(a.puntuacion.toFixed(1))}</span> · ` : ''}${esc(a.extra)}
              ${g ? ` · <span class="guardado">${esc(ESTADOS[g.estado])}</span>` : ''}
            </div>
            <div class="res-sin">${esc(a.sinopsis)}</div>
          </div>
        </div>`;
    }).join('');
  } catch (err) {
    if (err.name === 'AbortError') return;
    mensaje('No se pudo buscar: ' + err.message);
  }
}

function abrirResultado(el) {
  const anime = S.mapa.get(el.dataset.k);
  if (!anime) return;
  cerrarBuscador();
  abrirModal(anime);
}

export function iniciarBuscador() {
  const buscarConRetardo = debounce((q) => lanzarBusqueda(q), 350);

  $('buscar-input').addEventListener('input', (e) => {
    const q = e.target.value.trim();
    if (q.length < 2) {
      if (controlador) controlador.abort();
      return mensaje('Escribe al menos 2 letras para buscar.');
    }
    buscarConRetardo(q);
  });

  $('buscar-res').addEventListener('click', (e) => {
    const res = e.target.closest('.res');
    if (res) abrirResultado(res);
  });
  $('buscar-res').addEventListener('keydown', (e) => {
    const res = e.target.closest('.res');
    if (res && e.key === 'Enter') abrirResultado(res);
  });

  // Clic fuera del panel = cerrar
  $('buscador').addEventListener('click', (e) => {
    if (e.target === $('buscador')) cerrarBuscador();
  });
}
