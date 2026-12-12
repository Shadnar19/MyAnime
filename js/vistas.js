// =====================================================
// VISTAS: pinta Inicio (hero + filas) y Mi lista (recuento + filtros)
// =====================================================
import { $, esc } from './utils.js';
import { S, clave, registrar, buscarGuardado } from './state.js';
import { ESTADOS } from './config.js';
import { abrirModal } from './modal.js';

// ---------- Tarjeta reutilizable ----------
export function tarjeta(anime) {
  registrar(anime);
  const guardado = anime.estado ? anime : buscarGuardado(anime);
  const est = guardado ? guardado.estado : null;
  const img = anime.imagen
    ? `<img src="${esc(anime.imagen)}" alt="" loading="lazy">`
    : '';
  return `
    <article class="tarjeta" data-k="${clave(anime)}" tabindex="0">
      <div class="poster">
        ${img}
        ${est ? `<span class="chip-estado e-${est}">${esc(ESTADOS[est])}</span>` : ''}
        ${anime.puntuacion ? `<span class="chip-nota">★ ${esc(Number(anime.puntuacion).toFixed(1))}</span>` : ''}
        ${guardado && guardado.mi_puntuacion ? `<span class="chip-mia" title="Tu puntuación">Tú ${esc(guardado.mi_puntuacion)}</span>` : ''}
      </div>
      <h3>${esc(anime.titulo)}</h3>
      <p>${esc(anime.extra || '')}</p>
    </article>`;
}

// =====================================================
// INICIO
// =====================================================
let datosInicio = null;
let heroItems = [];
let heroIdx = 0;
let heroTimer = null;

export function mostrarCargaInicio() {
  const esq = Array.from({ length: 8 }, () =>
    '<article class="tarjeta esqueleto"><div class="poster"></div><h3>&nbsp;</h3></article>').join('');
  $('hero').innerHTML = '';
  $('filas').innerHTML = `<section class="fila"><div class="carril">${esq}</div></section>`;
}

export function mostrarErrorInicio(mensaje, alReintentar) {
  $('hero').innerHTML = '';
  $('filas').innerHTML = `
    <div class="vacio">
      <h2>No pudimos cargar los animes</h2>
      <p>${esc(mensaje)}</p>
      <button type="button" class="btn btn-acento" id="btn-reintentar">Reintentar</button>
    </div>`;
  $('btn-reintentar').onclick = alReintentar;
}

export function pintarInicio(datos) {
  if (datos) datosInicio = datos;
  if (!datosInicio) return;

  heroItems = datosInicio.trending.filter((a) => a.banner).slice(0, 5);
  pintarHero(true);

  const filas = [
    ['01', 'En emisión ahora', 'Lo más comentado de esta temporada', datosInicio.trending],
    ['02', 'Populares de siempre', 'Los más vistos de la historia', datosInicio.populares],
    ['03', 'Mejor valorados', 'Las obras con mejor nota de la comunidad', datosInicio.top]
  ];

  $('filas').innerHTML = filas.map(([num, titulo, sub, lista], i) => `
    <section class="fila">
      <div class="fila-cab">
        <span class="fila-num">${num}</span>
        <div><h2>${titulo}</h2><p>${sub}</p></div>
        <div class="fila-flechas">
          <button type="button" data-fila="${i}" data-dir="-1" aria-label="Anterior">‹</button>
          <button type="button" data-fila="${i}" data-dir="1" aria-label="Siguiente">›</button>
        </div>
      </div>
      <div class="carril" id="carril-${i}">${lista.map(tarjeta).join('')}</div>
    </section>`).join('');
}

// Repinta solo las filas (cuando cambia la lista guardada, para actualizar las etiquetas)
export function repintarInicio() {
  if (!datosInicio) return;
  // Conservar la posición de cada carrusel
  const pos = [0, 1, 2].map((i) => $('carril-' + i)?.scrollLeft || 0);
  pintarInicio();
  pos.forEach((p, i) => { const c = $('carril-' + i); if (c) c.scrollLeft = p; });
}

export function iniciarFilas() {
  $('filas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fila]');
    if (!b) return;
    const carril = $('carril-' + b.dataset.fila);
    carril.scrollBy({ left: Number(b.dataset.dir) * carril.clientWidth * 0.85, behavior: 'smooth' });
  });
}

// ---------- Hero rotativo ----------
function pintarHero(reiniciar) {
  clearInterval(heroTimer);
  if (!heroItems.length) { $('hero').innerHTML = ''; return; }
  if (reiniciar) heroIdx = 0;
  renderHero();
  heroTimer = setInterval(() => {
    heroIdx = (heroIdx + 1) % heroItems.length;
    renderHero();
  }, 7000);
}

function renderHero() {
  const a = heroItems[heroIdx];
  registrar(a);
  const hero = $('hero');
  hero.innerHTML = `
    <div class="hero-fondo"></div>
    <div class="hero-vela"></div>
    <div class="hero-cont">
      <p class="kicker">Nº ${heroIdx + 1} en tendencia</p>
      <h1>${esc(a.titulo)}</h1>
      <div class="hero-meta">
        ${a.puntuacion ? `<span class="nota">★ ${esc(a.puntuacion.toFixed(1))}</span>` : ''}
        <span>${esc(a.extra)}</span>
        <span>${esc((a.generos || []).slice(0, 3).join(' · '))}</span>
      </div>
      <p class="hero-sin">${esc(a.sinopsis)}</p>
      <div class="hero-botones">
        <button type="button" class="btn btn-acento" id="hero-ver">Ver ficha</button>
        <div class="hero-puntos">
          ${heroItems.map((_, i) => `<button type="button" data-i="${i}" class="${i === heroIdx ? 'activo' : ''}" aria-label="Anime ${i + 1}"></button>`).join('')}
        </div>
      </div>
    </div>`;
  hero.querySelector('.hero-fondo').style.backgroundImage = `url("${a.banner}")`;
  $('hero-ver').onclick = () => abrirModal(a);
  hero.querySelectorAll('.hero-puntos button').forEach((b) => b.onclick = () => {
    heroIdx = Number(b.dataset.i);
    pintarHero(false);
  });
}

// =====================================================
// MI LISTA
// =====================================================
export function pintarMis() {
  $('mis-aviso').classList.toggle('oculto', !!S.usuario);
  $('mis-contenido').classList.toggle('oculto', !S.usuario);
  if (!S.usuario) return;

  const lista = S.misAnimes;
  const total = lista.length;
  const cuenta = { viendo: 0, pendiente: 0, completado: 0 };
  lista.forEach((a) => { if (cuenta[a.estado] !== undefined) cuenta[a.estado]++; });

  const notas = lista.filter((a) => a.mi_puntuacion != null).map((a) => Number(a.mi_puntuacion));
  const media = notas.length ? (notas.reduce((x, y) => x + y, 0) / notas.length).toFixed(1) : '—';

  const pestanas = [['todos', 'Todos', total]]
    .concat(Object.entries(ESTADOS).map(([k, v]) => [k, v, cuenta[k]]));

  $('stats').innerHTML = `
    <div class="stats-cab">
      <div class="stat"><b>${total}</b><span>animes en tu lista</span></div>
      <div class="stat"><b>${cuenta.completado}</b><span>completados</span></div>
      <div class="stat"><b>${media}</b><span>tu nota media</span></div>
    </div>
    <div class="medidor" aria-hidden="true">
      ${Object.keys(ESTADOS).map((k) => `<i class="seg e-${k}" style="flex:${cuenta[k]} 1 0"></i>`).join('')}
    </div>
    <div class="tabs">
      ${pestanas.map(([k, nombre, n]) => `
        <button type="button" class="tab ${S.filtro === k ? 'activa' : ''}" data-f="${k}">
          ${k !== 'todos' ? `<span class="punto e-${k}"></span>` : ''}${nombre} <em>${n}</em>
        </button>`).join('')}
    </div>`;

  $('stats').querySelectorAll('.tab').forEach((t) => t.onclick = () => {
    S.filtro = t.dataset.f;
    pintarMis();
  });

  // Géneros más frecuentes
  const generos = {};
  lista.forEach((a) => (a.generos || []).forEach((g) => { generos[g] = (generos[g] || 0) + 1; }));
  const top = Object.entries(generos).sort((a, b) => b[1] - a[1]).slice(0, 6);
  $('generos-top').innerHTML = top.length
    ? `<span class="etq">Tus géneros:</span>` + top.map(([g, n]) => `<span class="tag">${esc(g)}<b>${n}</b></span>`).join('')
    : '';

  const visibles = S.filtro === 'todos' ? lista : lista.filter((a) => a.estado === S.filtro);
  $('grid-mis').innerHTML = visibles.length
    ? visibles.map(tarjeta).join('')
    : `<div class="vacio">
         <h2>${total ? 'Nada en este estado' : 'Tu lista está vacía'}</h2>
         <p>${total ? 'Cambia el filtro o añade más animes.' : 'Busca un anime y añádelo con el estado que quieras.'}</p>
         <button type="button" class="btn btn-acento" data-abrir-buscador>Buscar un anime</button>
       </div>`;
}
