// =====================================================
// APP: punto de entrada. Conecta todos los módulos.
// =====================================================
import { $, toast } from './utils.js';
import { S } from './state.js';
import * as Auth from './auth.js';
import * as DB from './db.js';
import * as API from './api.js';
import { iniciarIntro } from './intro.js';
import { abrirModal, cerrarModal, modalAbierto } from './modal.js';
import { iniciarBuscador, abrirBuscador, cerrarBuscador, buscadorAbierto } from './buscador.js';
import { iniciarCompartir, abrirCompartir, cerrarCompartir, compartirAbierto } from './compartir.js';
import { exportarCSV } from './exportar.js';
import {
  pintarInicio, repintarInicio, pintarMis, pintarPublica, iniciarFilas, iniciarMis,
  mostrarCargaInicio, mostrarErrorInicio
} from './vistas.js';

const VISTAS = ['inicio', 'mis', 'acceso', 'publica'];

// ---------- Navegación entre vistas ----------
function navegar(vista) {
  VISTAS.forEach((v) => $('vista-' + v).classList.toggle('oculto', v !== vista));
  document.querySelectorAll('.menu button').forEach((b) => b.classList.toggle('activo', b.dataset.vista === vista));
  if (vista === 'mis') pintarMis();
  window.scrollTo(0, 0);
}

document.addEventListener('navegar', (e) => navegar(e.detail));
document.querySelectorAll('.menu button').forEach((b) => b.addEventListener('click', () => navegar(b.dataset.vista)));

// ---------- Clics globales (delegación de eventos) ----------
document.addEventListener('click', (e) => {
  // Los controles rápidos de la tarjeta (favorito, estado, +1) tienen su propio manejador
  if (e.target.closest('.rapido, .corazon')) return;

  const item = e.target.closest('.tarjeta, .mini');
  if (item && S.mapa.has(item.dataset.k)) return abrirModal(S.mapa.get(item.dataset.k));

  const ir = e.target.closest('[data-ir]');
  if (ir) return navegar(ir.dataset.ir);

  if (e.target.closest('[data-abrir-buscador]')) abrirBuscador();
});

document.addEventListener('keydown', (e) => {
  const escribiendo = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

  if (e.key === 'Escape') {
    if (compartirAbierto()) cerrarCompartir();
    else if (modalAbierto()) cerrarModal();
    else if (buscadorAbierto()) cerrarBuscador();
  } else if (e.key === 'Enter' && document.activeElement?.classList.contains('tarjeta')) {
    const t = document.activeElement;
    if (S.mapa.has(t.dataset.k)) abrirModal(S.mapa.get(t.dataset.k));
  } else if ((e.key === '/' && !escribiendo) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault();
    if (!buscadorAbierto() && !modalAbierto() && !compartirAbierto()) abrirBuscador();
  }
});

$('btn-buscar').addEventListener('click', abrirBuscador);

// ---------- Exportar y compartir ----------
$('btn-exportar').addEventListener('click', () => {
  if (!S.misAnimes.length) return toast('Tu lista está vacía.', 'error');
  exportarCSV(S.misAnimes);
  toast('Lista exportada', 'ok');
});
$('btn-compartir').addEventListener('click', abrirCompartir);

// ---------- Sesión de usuario ----------
function pintarCabecera() {
  const u = S.usuario;
  $('user-email').textContent = u ? u.email : '';
  $('btn-entrar').classList.toggle('oculto', !!u);
  $('btn-salir').classList.toggle('oculto', !u);
}

function refrescarTodo() {
  pintarCabecera();
  pintarMis();
  repintarInicio();
}

async function aplicarUsuario(usuario) {
  S.usuario = usuario;
  S.filtro = 'todos';
  S.soloFav = false;
  S.generoFiltro = null;
  S.busqueda = '';
  S.misAnimes = [];
  if (usuario) {
    try { S.misAnimes = await DB.cargar(); }
    catch (err) { toast('No se pudo cargar tu lista: ' + err.message, 'error'); }
  }
  refrescarTodo();
}

document.addEventListener('lista-cambiada', refrescarTodo);

$('form-acceso').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('email').value.trim();
  const password = $('password').value;
  try {
    const usuario = await Auth.entrar(email, password);
    await aplicarUsuario(usuario);
    $('form-acceso').reset();
    toast('¡Bienvenido!', 'ok');
    navegar('mis');
  } catch (err) {
    toast('No se pudo iniciar sesión: ' + err.message, 'error');
  }
});

$('btn-registro').addEventListener('click', async () => {
  const email = $('email').value.trim();
  const password = $('password').value;
  if (!email || !password) return toast('Escribe correo y contraseña.', 'error');
  try {
    await Auth.registrar(email, password);
    toast('Registro correcto. Revisa tu correo para confirmar la cuenta.', 'ok');
  } catch (err) {
    toast('No se pudo registrar: ' + err.message, 'error');
  }
});

$('btn-salir').addEventListener('click', async () => {
  await Auth.salir();
  await aplicarUsuario(null);
  navegar('inicio');
});

$('btn-entrar').addEventListener('click', () => navegar('acceso'));
$('btn-invitado').addEventListener('click', () => navegar('inicio'));

// ---------- Arranque ----------
async function cargarInicio() {
  mostrarCargaInicio();
  try {
    pintarInicio(await API.portada());
  } catch (err) {
    mostrarErrorInicio(err.message, cargarInicio);
  }
}

// Si el enlace trae ?lista=TOKEN, se abre esa lista compartida
async function cargarPublica(token) {
  navegar('publica');
  try {
    pintarPublica(await DB.listaPublica(token));
  } catch (err) {
    pintarPublica([], 'No se pudo cargar la lista: ' + err.message);
  }
}

iniciarIntro();
iniciarBuscador();
iniciarCompartir();
iniciarFilas();
iniciarMis();
cargarInicio();

const tokenPublico = new URLSearchParams(location.search).get('lista');
if (tokenPublico) cargarPublica(tokenPublico);

Auth.sesionActual().then((u) => { if (u) aplicarUsuario(u); });
