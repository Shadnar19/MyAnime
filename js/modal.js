// =====================================================
// MODAL de ficha: detalle + estado + nota + progreso + fecha + notas + favorito
// =====================================================
import { $, esc, toast, navegar, hoy, totalEpisodios } from './utils.js';
import { S, buscarGuardado } from './state.js';
import { ESTADOS } from './config.js';
import * as DB from './db.js';
import * as A from './acciones.js';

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
  // Si estabas escribiendo una nota, el blur dispara el guardado antes de cerrar
  if ($('modal').contains(document.activeElement)) document.activeElement.blur();
  $('modal').classList.add('oculto');
  document.body.classList.remove('sin-scroll');
  actual = null;
}

// Ejecuta una acción, avisa y repinta la ficha
async function hacer(fn, mensaje) {
  try {
    await fn();
    if (mensaje) toast(mensaje, 'ok');
    if (actual) pintarAcciones();
  } catch (err) {
    toast(err.message || 'No se pudo guardar.', 'error');
  }
}

// Vista de solo lectura (lista compartida por otra persona)
function pintarLectura(cont) {
  const g = actual;
  const total = totalEpisodios(g);
  cont.innerHTML = `
    <div class="bloque">
      <p class="aviso">En su lista:
        <b class="mi-nota-num">${esc(ESTADOS[g.estado] || g.estado)}</b>
        ${g.favorito ? '<span class="mi-nota-num">♥ Favorito</span>' : ''}</p>
      ${g.mi_puntuacion ? `<p class="aviso">Su puntuación: <b class="mi-nota-num">${esc(g.mi_puntuacion)}/10</b></p>` : ''}
      ${g.estado === 'viendo' ? `<p class="aviso">Progreso: ${esc(g.episodio_actual || 0)}${total ? ' / ' + total : ''} episodios</p>` : ''}
    </div>`;
}

function pintarAcciones() {
  const cont = $('modal-acciones');
  if (actual._pub) return pintarLectura(cont);

  if (!S.usuario) {
    cont.innerHTML = `
      <p class="aviso">Inicia sesión para guardar este anime en tu lista.</p>
      <button type="button" class="btn btn-acento" id="m-login">Entrar o registrarme</button>`;
    $('m-login').onclick = () => { cerrarModal(); navegar('acceso'); };
    return;
  }

  const g = buscarGuardado(actual);
  const nota = g ? (g.mi_puntuacion ?? null) : notaPendiente;
  const estrellas = Array.from({ length: 10 }, (_, i) => i + 1).map((n) =>
    `<button type="button" class="estrella ${nota && nota >= n ? 'on' : ''}" data-n="${n}" aria-label="${n} de 10">★</button>`
  ).join('');

  let extra = '';
  if (g) {
    const total = totalEpisodios(g);
    const ep = g.episodio_actual || 0;
    extra = `
      <div class="bloque">
        <p class="aviso">Progreso</p>
        <div class="progreso-fila">
          <button type="button" class="paso" data-p="-1" aria-label="Un episodio menos">−</button>
          <input type="number" class="campo" id="m-ep" min="0" ${total ? `max="${total}"` : ''} value="${ep}" aria-label="Episodio actual">
          <button type="button" class="paso" data-p="1" aria-label="Un episodio más">+</button>
          <span class="suave">${total ? `de ${total} episodios` : 'episodios'}</span>
        </div>
      </div>
      ${g.estado === 'completado' ? `
      <div class="bloque">
        <p class="aviso">Terminado el</p>
        <input type="date" class="campo" id="m-fecha" value="${esc(g.fecha_fin || '')}" max="${hoy()}">
      </div>` : ''}
      <div class="bloque">
        <p class="aviso">Mis notas</p>
        <textarea class="campo" id="m-notas" maxlength="1000" placeholder="Lo que quieras recordar: qué te pareció, qué temporada es la mejor…">${esc(g.notas || '')}</textarea>
      </div>`;
  }

  cont.innerHTML = `
    <div class="bloque">
      <p class="aviso">Tu puntuación ${nota ? `<b class="mi-nota-num">${nota}/10</b>` : '<span class="opc">(opcional)</span>'}</p>
      <div class="estrellas" role="group" aria-label="Tu puntuación">${estrellas}</div>
    </div>
    <div class="bloque">
      <p class="aviso">${g ? 'Estado en tu lista:' : 'Añadir a mi lista como:'}</p>
      <div class="pills">
        ${Object.entries(ESTADOS).map(([k, v]) =>
          `<button type="button" class="pill p-${k} ${g && g.estado === k ? 'activa' : ''}" data-e="${k}">${v}</button>`
        ).join('')}
        ${g ? `<button type="button" class="pill p-fav ${g.favorito ? 'activa' : ''}" id="m-fav">♥ Favorito</button>` : ''}
      </div>
    </div>
    ${extra}
    ${g ? '<button type="button" class="btn btn-peligro" id="m-borrar">Quitar de mi lista</button>' : ''}`;

  cont.querySelectorAll('.pill[data-e]').forEach((b) => b.onclick = () => elegirEstado(b.dataset.e));
  cont.querySelectorAll('.estrella').forEach((b) => b.onclick = () => elegirNota(Number(b.dataset.n)));
  if (!g) return;

  $('m-fav').onclick = () => hacer(() => A.alternarFavorito(buscarGuardado(actual)));
  $('m-borrar').onclick = quitar;
  cont.querySelectorAll('.paso').forEach((b) => b.onclick = () =>
    hacer(() => A.fijarEpisodio(buscarGuardado(actual), (buscarGuardado(actual).episodio_actual || 0) + Number(b.dataset.p))));
  $('m-ep').onchange = (e) => hacer(() => A.fijarEpisodio(buscarGuardado(actual), e.target.value));
  if ($('m-fecha')) $('m-fecha').onchange = (e) => hacer(() => A.cambiarFechaFin(buscarGuardado(actual), e.target.value), 'Fecha guardada');
  $('m-notas').onchange = (e) => hacer(() => A.cambiarNotas(buscarGuardado(actual), e.target.value), 'Notas guardadas');
}

// Puntuar: si el anime ya está guardado se actualiza en la BD; si no, se guarda al añadirlo
async function elegirNota(n) {
  const g = buscarGuardado(actual);
  const previa = g ? (g.mi_puntuacion ?? null) : notaPendiente;
  const nueva = previa === n ? null : n; // pulsar la misma estrella quita la nota
  if (!g) {
    notaPendiente = nueva;
    return pintarAcciones();
  }
  hacer(() => A.cambiarNota(g, nueva), nueva ? `Puntuación guardada: ${nueva}/10` : 'Puntuación quitada');
}

async function elegirEstado(nuevo) {
  const g = buscarGuardado(actual);
  if (g && g.estado === nuevo) return;
  hacer(async () => {
    if (g) await A.cambiarEstado(g, nuevo);
    else { await DB.guardar(actual, nuevo, notaPendiente); await A.recargar(); }
  }, g ? 'Estado actualizado: ' + ESTADOS[nuevo] : 'Añadido a tu lista');
}

async function quitar() {
  const g = buscarGuardado(actual);
  if (!g || !confirm('¿Quitar este anime de tu lista?')) return;
  try {
    await DB.borrar(g.id);
    toast('Quitado de tu lista', 'ok');
    cerrarModal();
    await A.recargar();
  } catch (err) {
    toast(err.message || 'No se pudo borrar.', 'error');
  }
}

// Cerrar con la X o haciendo clic fuera de la caja
$('modal-cerrar').addEventListener('click', cerrarModal);
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) cerrarModal(); });
