// =====================================================
// VISTAS: Inicio (hero + filas), Mi lista (estadísticas, filtros, tarjetas)
// y Lista pública (enlace compartido)
// =====================================================
import { $, esc, toast, totalEpisodios, normalizarTexto } from './utils.js';
import { S, clave, registrar, buscarGuardado } from './state.js';
import { ESTADOS } from './config.js';
import { abrirModal } from './modal.js';
import * as A from './acciones.js';

// =====================================================
// Tarjeta reutilizable
//   opts.mis  -> controles rápidos (favorito, estado, +1 episodio)
// =====================================================
export function tarjeta(anime, opts = {}) {
  registrar(anime);
  const g = anime.estado ? anime : buscarGuardado(anime);
  const est = g ? g.estado : null;
  const total = g ? totalEpisodios(g) : null;
  const ep = g ? (g.episodio_actual || 0) : 0;
  const viendo = est === 'viendo';

  const corazon = opts.mis && g
    ? `<button type="button" class="corazon ${g.favorito ? 'on' : ''}" data-id="${g.id}" aria-label="Favorito" aria-pressed="${!!g.favorito}">♥</button>`
    : (g && g.favorito ? '<span class="corazon on fija" aria-label="Favorito">♥</span>' : '');

  const barra = opts.mis && viendo && total
    ? `<div class="barra-prog" aria-hidden="true"><i style="width:${Math.min(100, Math.round(ep / total * 100))}%"></i></div>` : '';

  const rapido = opts.mis && g ? `
    <div class="rapido">
      <select class="estado-rapido" data-id="${g.id}" aria-label="Cambiar estado">
        ${Object.entries(ESTADOS).map(([k, v]) => `<option value="${k}" ${est === k ? 'selected' : ''}>${v}</option>`).join('')}
      </select>
      ${viendo ? `<button type="button" class="mas-ep" data-id="${g.id}" title="Sumar un episodio">+1 ep</button>` : ''}
    </div>` : '';

  return `
    <article class="tarjeta" data-k="${clave(anime)}" tabindex="0">
      <div class="poster">
        ${anime.imagen ? `<img src="${esc(anime.imagen)}" alt="" loading="lazy">` : ''}
        ${est ? `<span class="chip-estado e-${est}">${esc(ESTADOS[est])}</span>` : ''}
        ${corazon}
        ${anime.puntuacion ? `<span class="chip-nota">★ ${esc(Number(anime.puntuacion).toFixed(1))}</span>` : ''}
        ${g && g.mi_puntuacion ? `<span class="chip-mia" title="Puntuación personal">${opts.mis ? 'Tú' : '★'} ${esc(g.mi_puntuacion)}</span>` : ''}
        ${barra}
      </div>
      <h3>${esc(anime.titulo)}</h3>
      <p>${esc(anime.extra || '')}</p>
      ${opts.mis && viendo ? `<p class="prog-txt">Ep. ${ep}${total ? ' / ' + total : ''}</p>` : ''}
      ${rapido}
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
      <div class="carril" id="carril-${i}">${lista.map((a) => tarjeta(a)).join('')}</div>
    </section>`).join('');
}

// Repinta solo las filas (cuando cambia la lista guardada, para actualizar las etiquetas)
export function repintarInicio() {
  if (!datosInicio) return;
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
  renderHero(true);
  heroTimer = setInterval(() => {
    // No rotar mientras Inicio está oculto (estás en Mi lista o en el acceso)
    if ($('vista-inicio').classList.contains('oculto')) return;
    heroIdx = (heroIdx + 1) % heroItems.length;
    renderHero(true);
  }, 7000);
}

function renderHero(animar) {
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
  if (animar) {
    const cont = hero.querySelector('.hero-cont');
    cont.classList.add('entra');
    cont.addEventListener('animationend', () => cont.classList.remove('entra'), { once: true });
  }
  $('hero-ver').onclick = () => abrirModal(a);
  hero.querySelectorAll('.hero-puntos button').forEach((b) => b.onclick = () => {
    heroIdx = Number(b.dataset.i);
    pintarHero(false);
  });
}

// =====================================================
// Utilidades de estadísticas (las usan Mi lista y la lista pública)
// =====================================================
const epVistos = (a) => a.estado === 'completado'
  ? (totalEpisodios(a) ?? a.episodio_actual ?? 0)
  : (a.episodio_actual || 0);

function contarEstados(lista) {
  const c = { viendo: 0, pendiente: 0, completado: 0 };
  lista.forEach((a) => { if (c[a.estado] !== undefined) c[a.estado]++; });
  return c;
}

function statsHTML(lista, filtroActual, etiquetaNota) {
  const c = contarEstados(lista);
  const notas = lista.filter((a) => a.mi_puntuacion != null).map((a) => Number(a.mi_puntuacion));
  const media = notas.length ? (notas.reduce((x, y) => x + y, 0) / notas.length).toFixed(1) : '—';
  const eps = lista.reduce((s, a) => s + epVistos(a), 0);
  const pestanas = [['todos', 'Todos', lista.length]]
    .concat(Object.entries(ESTADOS).map(([k, v]) => [k, v, c[k]]));

  return `
    <div class="stats-cab">
      <div class="stat"><b>${lista.length}</b><span>animes en la lista</span></div>
      <div class="stat"><b>${c.completado}</b><span>completados</span></div>
      <div class="stat"><b>${eps}</b><span>episodios vistos</span></div>
      <div class="stat"><b>${media}</b><span>${etiquetaNota}</span></div>
    </div>
    <div class="medidor" aria-hidden="true">
      ${Object.keys(ESTADOS).map((k) => `<i class="seg e-${k}" style="flex:${c[k]} 1 0"></i>`).join('')}
    </div>
    <div class="tabs">
      ${pestanas.map(([k, nombre, n]) => `
        <button type="button" class="tab ${filtroActual === k ? 'activa' : ''}" data-f="${k}">
          ${k !== 'todos' ? `<span class="punto e-${k}"></span>` : ''}${nombre} <em>${n}</em>
        </button>`).join('')}
    </div>`;
}

// =====================================================
// MI LISTA
// =====================================================
function graficosHTML(lista) {
  if (!lista.length) return '';

  // Géneros más frecuentes (cada barra filtra al pulsarla)
  const g = {};
  lista.forEach((a) => (a.generos || []).forEach((x) => { g[x] = (g[x] || 0) + 1; }));
  const top = Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = top.length ? top[0][1] : 1;
  const generos = top.length
    ? top.map(([nom, n]) => `
        <button type="button" class="barra-gen ${S.generoFiltro === nom ? 'activa' : ''}" data-g="${esc(nom)}" title="Filtrar por ${esc(nom)}">
          <span class="nom">${esc(nom)}</span>
          <span class="pista"><i style="width:${Math.round(n / max * 100)}%"></i></span>
          <b>${n}</b>
        </button>`).join('')
    : '<p class="suave">Aún no hay géneros.</p>';

  // Tu top (mejor puntuados por ti)
  const puntuados = lista.filter((a) => a.mi_puntuacion != null);
  const tuTop = puntuados.slice().sort((a, b) => b.mi_puntuacion - a.mi_puntuacion).slice(0, 5);
  const mini = (a, valor, clase = '') => {
    registrar(a);
    return `<button type="button" class="mini" data-k="${clave(a)}">
      <img src="${esc(a.imagen || '')}" alt="" loading="lazy"><span>${esc(a.titulo)}</span><b class="${clase}">${valor}</b></button>`;
  };
  const topHTML = tuTop.length
    ? tuTop.map((a) => mini(a, '★ ' + a.mi_puntuacion)).join('')
    : '<p class="suave">Puntúa animes para ver tu top.</p>';

  // Tú vs AniList
  const difs = lista
    .filter((a) => a.mi_puntuacion != null && a.puntuacion != null)
    .map((a) => ({ a, d: Number(a.mi_puntuacion) - Number(a.puntuacion) }));
  const arriba = difs.filter((x) => x.d > 0).sort((x, y) => y.d - x.d).slice(0, 3);
  const abajo = difs.filter((x) => x.d < 0).sort((x, y) => x.d - y.d).slice(0, 3);
  const fmt = (d) => (d > 0 ? '+' : '') + d.toFixed(1);
  const compHTML = difs.length
    ? `${arriba.length ? '<p class="sub">Los puntúas más alto que AniList</p>' + arriba.map((x) => mini(x.a, fmt(x.d), 'sube')).join('') : ''}
       ${abajo.length ? '<p class="sub">Los puntúas más bajo</p>' + abajo.map((x) => mini(x.a, fmt(x.d), 'baja')).join('') : ''}`
    : '<p class="suave">Puntúa animes para compararte con AniList.</p>';

  return `
    <div class="graf"><h3>Tus géneros</h3>${generos}</div>
    <div class="graf"><h3>Tu top</h3>${topHTML}</div>
    <div class="graf"><h3>Tú vs AniList</h3>${compHTML}</div>`;
}

// Aplica búsqueda, filtros y orden
function listaFiltrada() {
  let l = S.misAnimes.slice();
  if (S.filtro !== 'todos') l = l.filter((a) => a.estado === S.filtro);
  if (S.soloFav) l = l.filter((a) => a.favorito);
  if (S.generoFiltro) l = l.filter((a) => (a.generos || []).includes(S.generoFiltro));
  const q = normalizarTexto(S.busqueda.trim());
  if (q) l = l.filter((a) => normalizarTexto(a.titulo).includes(q));

  const num = (v) => (v == null ? -1 : Number(v));
  const orden = {
    reciente: () => 0, // ya viene ordenado por fecha de alta
    antiguo: () => { l.reverse(); return 0; },
    mi_nota: (a, b) => num(b.mi_puntuacion) - num(a.mi_puntuacion),
    nota_anilist: (a, b) => num(b.puntuacion) - num(a.puntuacion),
    titulo: (a, b) => a.titulo.localeCompare(b.titulo, 'es'),
    terminado: (a, b) => (b.fecha_fin || '').localeCompare(a.fecha_fin || '')
  }[S.orden] || (() => 0);
  if (S.orden === 'antiguo') orden(); else l.sort(orden);
  return l;
}

export function pintarGridMis() {
  const l = listaFiltrada();
  const total = S.misAnimes.length;
  const hayFiltros = S.filtro !== 'todos' || S.soloFav || S.generoFiltro || S.busqueda.trim();

  $('mis-resumen').innerHTML = total
    ? `<span>${hayFiltros ? `Mostrando ${l.length} de ${total}` : `${total} ${total === 1 ? 'anime' : 'animes'}`}</span>` +
      (S.generoFiltro ? `<button type="button" class="chip-filtro" data-quitar-genero>${esc(S.generoFiltro)} ✕</button>` : '')
    : '';

  $('grid-mis').innerHTML = l.length
    ? l.map((a) => tarjeta(a, { mis: true })).join('')
    : `<div class="vacio">
         <h2>${total ? 'Sin resultados' : 'Tu lista está vacía'}</h2>
         <p>${total ? 'Prueba con otro filtro o con otra búsqueda.' : 'Busca un anime y añádelo con el estado que quieras.'}</p>
         ${total ? '<button type="button" class="btn btn-fantasma" id="btn-limpiar">Quitar filtros</button>'
                 : '<button type="button" class="btn btn-acento" data-abrir-buscador>Buscar un anime</button>'}
       </div>`;
}

export function pintarMis() {
  $('mis-aviso').classList.toggle('oculto', !!S.usuario);
  $('mis-contenido').classList.toggle('oculto', !S.usuario);
  if (!S.usuario) return;

  $('stats').innerHTML = statsHTML(S.misAnimes, S.filtro, 'tu nota media');
  $('stats').querySelectorAll('.tab').forEach((t) => t.onclick = () => {
    S.filtro = t.dataset.f;
    pintarMis();
  });

  $('graficos').innerHTML = graficosHTML(S.misAnimes);

  // Sincronizar los controles con el estado
  if ($('mis-busca').value !== S.busqueda) $('mis-busca').value = S.busqueda;
  $('mis-orden').value = S.orden;
  $('mis-fav').classList.toggle('activa', S.soloFav);

  pintarGridMis();
}

function limpiarFiltros() {
  S.filtro = 'todos'; S.soloFav = false; S.generoFiltro = null; S.busqueda = '';
  pintarMis();
}

// Busca la fila guardada de un botón/selector de la tarjeta
const filaDe = (el) => S.misAnimes.find((a) => String(a.id) === el.dataset.id);

async function seguro(fn) {
  try { await fn(); } catch (err) { toast(err.message || 'No se pudo guardar.', 'error'); }
}

export function iniciarMis() {
  $('mis-busca').addEventListener('input', (e) => { S.busqueda = e.target.value; pintarGridMis(); });
  $('mis-orden').addEventListener('change', (e) => { S.orden = e.target.value; pintarGridMis(); });
  $('mis-fav').addEventListener('click', () => {
    S.soloFav = !S.soloFav;
    $('mis-fav').classList.toggle('activa', S.soloFav);
    pintarGridMis();
  });

  $('graficos').addEventListener('click', (e) => {
    const b = e.target.closest('.barra-gen');
    if (!b) return;
    S.generoFiltro = S.generoFiltro === b.dataset.g ? null : b.dataset.g;
    pintarMis();
  });

  $('mis-resumen').addEventListener('click', (e) => {
    if (e.target.closest('[data-quitar-genero]')) { S.generoFiltro = null; pintarMis(); }
  });

  // Controles rápidos dentro de las tarjetas
  $('grid-mis').addEventListener('click', (e) => {
    if (e.target.closest('#btn-limpiar')) return limpiarFiltros();
    const corazon = e.target.closest('.corazon');
    if (corazon) { const f = filaDe(corazon); if (f) seguro(() => A.alternarFavorito(f)); return; }
    const mas = e.target.closest('.mas-ep');
    if (mas) {
      const f = filaDe(mas);
      if (f) seguro(async () => {
        await A.sumarEpisodio(f);
        toast('+1 episodio', 'ok');
      });
    }
  });
  $('grid-mis').addEventListener('change', (e) => {
    const sel = e.target.closest('.estado-rapido');
    if (!sel) return;
    const f = filaDe(sel);
    if (f) seguro(async () => {
      await A.cambiarEstado(f, sel.value);
      toast('Estado actualizado: ' + ESTADOS[sel.value], 'ok');
    });
  });

  // Lista pública: pestañas
  $('pub-stats').addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (t) { S.filtroPub = t.dataset.f; pintarPublica(); }
  });
}

// =====================================================
// LISTA PÚBLICA (solo lectura)
// =====================================================
let publica = [];

export function pintarPublica(lista, error) {
  if (lista) {
    publica = lista.map((a, i) => ({ ...a, _k: 'p' + i, _pub: true }));
    S.filtroPub = 'todos';
  }
  const hay = publica.length > 0;
  $('pub-vacio').classList.toggle('oculto', hay);
  $('pub-contenido').classList.toggle('oculto', !hay);
  if (error) $('pub-vacio-txt').textContent = error;
  if (!hay) return;

  $('pub-stats').innerHTML = statsHTML(publica, S.filtroPub, 'su nota media');
  const l = S.filtroPub === 'todos' ? publica : publica.filter((a) => a.estado === S.filtroPub);
  $('grid-pub').innerHTML = l.map((a) => tarjeta(a)).join('');
}
