// =====================================================
// MODAL de ficha: detalle + elegir estado + quitar de la lista
// =====================================================
import { $, esc, toast, navegar, avisarCambioLista } from './utils.js';
import { S, buscarGuardado } from './state.js';
import { ESTADOS } from './config.js';
import * as DB from './db.js';

let actual = null;

export const modalAbierto = () => !$('modal').classList.contains('oculto');

export function abrirModal(anime) {
  actual = anime;
  const img = $('modal-img');
  img.src = anime.imagen || '';
  img.alt = anime.titulo;

  $('modal-titulo').textContent = anime.titulo;
  $('modal-meta').innerHTML =
    (anime.puntuacion ? `<span class="nota">★ ${esc(Number(anime.puntuacion).toFixed(1))}</span>` : '<span>Sin puntuación</span>') +
    (anime.extra ? `<span>${esc(anime.extra)}</span>` : '');
  $('modal-generos').innerHTML = (anime.generos || []).map((g) => `<span class="tag">${esc(g)}</span>`).join('');
  $('modal-sin').textContent = anime.sinopsis || 'Sin sinopsis disponible.';

  pintarAcciones();
  $('modal').classList.remove('oculto');
  document.body.classList.add('sin-scroll');
}

export function cerrarModal() {
  $('modal').classList.add('oculto');
  document.body.classList.remove('sin-scroll');
  actual = null;
}

function pintarAcciones() {
  const cont = $('modal-acciones');

  if (!S.usuario) {
    cont.innerHTML = `
      <p class="aviso">Inicia sesión para guardar este anime en tu lista.</p>
      <button type="button" class="btn btn-acento" id="m-login">Entrar o registrarme</button>`;
    $('m-login').onclick = () => { cerrarModal(); navegar('acceso'); };
    return;
  }

  const guardado = buscarGuardado(actual);
  cont.innerHTML = `
    <p class="aviso">${guardado ? 'Estado en tu lista:' : 'Añadir a mi lista como:'}</p>
    <div class="pills">
      ${Object.entries(ESTADOS).map(([k, v]) =>
        `<button type="button" class="pill p-${k} ${guardado && guardado.estado === k ? 'activa' : ''}" data-e="${k}">${v}</button>`
      ).join('')}
    </div>
    ${guardado ? '<button type="button" class="btn btn-peligro" id="m-borrar">Quitar de mi lista</button>' : ''}`;

  cont.querySelectorAll('.pill').forEach((b) => b.onclick = () => elegirEstado(b.dataset.e));
  const borrar = $('m-borrar');
  if (borrar) borrar.onclick = quitar;
}

async function recargar() {
  S.misAnimes = await DB.cargar();
  avisarCambioLista();
  if (actual) pintarAcciones();
}

async function elegirEstado(nuevo) {
  const guardado = buscarGuardado(actual);
  try {
    if (guardado) {
      if (guardado.estado === nuevo) return;
      await DB.cambiarEstado(guardado.id, nuevo);
      toast('Estado actualizado: ' + ESTADOS[nuevo], 'ok');
    } else {
      await DB.guardar(actual, nuevo);
      toast('Añadido a tu lista', 'ok');
    }
    await recargar();
  } catch (err) {
    toast(err.message || 'No se pudo guardar.', 'error');
  }
}

async function quitar() {
  const guardado = buscarGuardado(actual);
  if (!guardado || !confirm('¿Quitar este anime de tu lista?')) return;
  try {
    await DB.borrar(guardado.id);
    toast('Quitado de tu lista', 'ok');
    cerrarModal();
    S.misAnimes = await DB.cargar();
    avisarCambioLista();
  } catch (err) {
    toast(err.message || 'No se pudo borrar.', 'error');
  }
}

// Cerrar con la X o haciendo clic fuera de la caja
$('modal-cerrar').addEventListener('click', cerrarModal);
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) cerrarModal(); });
