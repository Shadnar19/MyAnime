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
import {
  pintarInicio, repintarInicio, pintarMis, iniciarFilas,
  mostrarCargaInicio, mostrarErrorInicio
} from './vistas.js';

// ---------- Navegación entre vistas ----------
function navegar(vista) {
  ['inicio', 'mis', 'acceso'].forEach((v) => $('vista-' + v).classList.toggle('oculto', v !== vista));
  document.querySelectorAll('.menu button').forEach((b) => b.classList.toggle('activo', b.dataset.vista === vista));
  if (vista === 'mis') pintarMis();
  window.scrollTo(0, 0);
}

document.addEventListener('navegar', (e) => navegar(e.detail));
document.querySelectorAll('.menu button').forEach((b) => b.addEventListener('click', () => navegar(b.dataset.vista)));

// ---------- Clics globales (delegación de eventos) ----------
document.addEventListener('click', (e) => {
  const tarjeta = e.target.closest('.tarjeta');
  if (tarjeta && S.mapa.has(tarjeta.dataset.k)) return abrirModal(S.mapa.get(tarjeta.dataset.k));

  const ir = e.target.closest('[data-ir]');
  if (ir) return navegar(ir.dataset.ir);

  if (e.target.closest('[data-abrir-buscador]')) abrirBuscador();
});

document.addEventListener('keydown', (e) => {
  const escribiendo = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);

  if (e.key === 'Escape') {
    if (modalAbierto()) cerrarModal();
    else if (buscadorAbierto()) cerrarBuscador();
  } else if (e.key === 'Enter' && document.activeElement?.classList.contains('tarjeta')) {
    const t = document.activeElement;
    if (S.mapa.has(t.dataset.k)) abrirModal(S.mapa.get(t.dataset.k));
  } else if ((e.key === '/' && !escribiendo) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault();
    if (!buscadorAbierto() && !modalAbierto()) abrirBuscador();
  }
});

$('btn-buscar').addEventListener('click', abrirBuscador);

// ---------- Sesión de usuario ----------
function pintarCabecera() {
  const u = S.usuario;
  $('user-email').textContent = u ? u.email : '';
  $('btn-entrar').classList.toggle('oculto', !!u);
  $('btn-salir').classList.toggle('oculto', !u);
  const badge = $('badge-total');
  badge.textContent = S.misAnimes.length;
  badge.classList.toggle('oculto', !u || S.misAnimes.length === 0);
}

function refrescarTodo() {
  pintarCabecera();
  pintarMis();
  repintarInicio();
}

async function aplicarUsuario(usuario) {
  S.usuario = usuario;
  S.filtro = 'todos';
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

iniciarIntro();
iniciarBuscador();
iniciarFilas();
cargarInicio();
Auth.sesionActual().then((u) => { if (u) aplicarUsuario(u); });
