// =====================================================
// MODAL de ficha: detalle + elegir estado + quitar de la lista
// =====================================================
import { $, esc, toast, navegar, avisarCambioLista } from './utils.js';
import { S, buscarGuardado } from './state.js';
import { ESTADOS } from './config.js';
import * as DB from './db.js';

let actual = null;
let notaPendiente = null; // tu nota elegida ANTES de añadir el anime a la lista

export const modalAbierto = () => !$('modal').classList.contains('oculto');

export function abrirModal(anime) {
  actual = anime;
  notaPendiente = null;
  $('modal-sin').scrollTop = 0;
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
  const nota = guardado ? (guardado.mi_puntuacion ?? null) : notaPendiente;
  const estrellas = Array.from({ length: 10 }, (_, i) => i + 1).map((n) =>
    `<button type="button" class="estrella ${nota && nota >= n ? 'on' : ''}" data-n="${n}" aria-label="${n} de 10">★</button>`
  ).join('');

  cont.innerHTML = `
    <div class="bloque">
      <p class="aviso">Tu puntuación ${nota ? `<b class="mi-nota-num">${nota}/10</b>` : '<span class="opc">(opcional)</span>'}</p>
      <div class="estrellas" role="group" aria-label="Tu puntuación">${estrellas}</div>
    </div>
    <div class="bloque">
      <p class="aviso">${guardado ? 'Estado en tu lista:' : 'Añadir a mi lista como:'}</p>
      <div class="pills">
        ${Object.entries(ESTADOS).map(([k, v]) =>
          `<button type="button" class="pill p-${k} ${guardado && guardado.estado === k ? 'activa' : ''}" data-e="${k}">${v}</button>`
        ).join('')}
      </div>
    </div>
    ${guardado ? '<button type="button" class="btn btn-peligro" id="m-borrar">Quitar de mi lista</button>' : ''}`;

  cont.querySelectorAll('.pill').forEach((b) => b.onclick = () => elegirEstado(b.dataset.e));
  cont.querySelectorAll('.estrella').forEach((b) => b.onclick = () => elegirNota(Number(b.dataset.n)));
  const borrar = $('m-borrar');
  if (borrar) borrar.onclick = quitar;
}

// Puntuar: si el anime ya está guardado se actualiza en la BD; si no, se guarda al añadirlo
async function elegirNota(n) {
  const guardado = buscarGuardado(actual);
  const actualNota = guardado ? (guardado.mi_puntuacion ?? null) : notaPendiente;
  const nueva = actualNota === n ? null : n; // pulsar la misma estrella quita la nota
  if (!guardado) {
    notaPendiente = nueva;
    return pintarAcciones();
  }
  try {
    await DB.cambiarNota(guardado.id, nueva);
    toast(nueva ? `Puntuación guardada: ${nueva}/10` : 'Puntuación quitada', 'ok');
    await recargar();
  } catch (err) {
    toast(err.message || 'No se pudo guardar la puntuación.', 'error');
  }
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
      await DB.guardar(actual, nuevo, notaPendiente);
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
