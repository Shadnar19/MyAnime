// =====================================================
// COMPARTIR: enlace público de solo lectura a tu lista
// =====================================================
import { $, esc, toast } from './utils.js';
import { S } from './state.js';
import * as DB from './db.js';

let fila = null; // fila de listas_publicas del usuario (o null si aún no tiene enlace)

const urlDe = (token) => `${location.origin}${location.pathname}?lista=${token}`;

export const compartirAbierto = () => !$('modal-compartir').classList.contains('oculto');

export function cerrarCompartir() {
  $('modal-compartir').classList.add('oculto');
  document.body.classList.remove('sin-scroll');
}

export async function abrirCompartir() {
  if (!S.usuario) return toast('Inicia sesión para compartir tu lista.', 'error');
  $('modal-compartir').classList.remove('oculto');
  document.body.classList.add('sin-scroll');
  $('compartir-cuerpo').innerHTML = '<p class="suave">Cargando…</p>';
  try {
    fila = await DB.miEnlace();
    pintar();
  } catch (err) {
    $('compartir-cuerpo').innerHTML = `<p class="suave">No se pudo cargar: ${esc(err.message)}. ¿Has ejecutado el SQL nuevo en Supabase?</p>`;
  }
}

function pintar() {
  const cuerpo = $('compartir-cuerpo');

  if (!fila) {
    cuerpo.innerHTML = `
      <p class="suave">Crea un enlace para que otras personas puedan ver tu lista (solo lectura).
      No se comparten tus notas personales.</p>
      <button type="button" class="btn btn-acento" id="c-crear">Crear enlace</button>`;
    $('c-crear').onclick = () => accion(async () => { fila = await DB.crearEnlace(); }, 'Enlace creado');
    return;
  }

  cuerpo.innerHTML = `
    <p class="suave">${fila.activa
      ? 'Cualquiera que tenga este enlace puede ver tu lista (sin tus notas personales).'
      : 'El enlace está desactivado: nadie puede ver tu lista ahora mismo.'}</p>
    <div class="enlace-caja">
      <input type="text" id="c-url" readonly value="${esc(urlDe(fila.token))}" ${fila.activa ? '' : 'disabled'}>
      <button type="button" class="btn btn-acento" id="c-copiar" ${fila.activa ? '' : 'disabled'}>Copiar</button>
    </div>
    <div class="fila-botones">
      <button type="button" class="btn btn-fantasma" id="c-toggle">${fila.activa ? 'Desactivar enlace' : 'Activar enlace'}</button>
      <button type="button" class="btn btn-fantasma" id="c-nuevo">Generar enlace nuevo</button>
    </div>`;

  $('c-copiar').onclick = copiar;
  $('c-toggle').onclick = () => accion(
    async () => { fila = await DB.actualizarEnlace(fila.user_id, { activa: !fila.activa }); },
    fila.activa ? 'Enlace desactivado' : 'Enlace activado'
  );
  $('c-nuevo').onclick = () => {
    if (!confirm('El enlace anterior dejará de funcionar. ¿Generar uno nuevo?')) return;
    accion(async () => {
      const token = crypto.randomUUID().replace(/-/g, '');
      fila = await DB.actualizarEnlace(fila.user_id, { token, activa: true });
    }, 'Enlace nuevo generado');
  };
}

async function accion(fn, mensaje) {
  try {
    await fn();
    toast(mensaje, 'ok');
    pintar();
  } catch (err) {
    toast(err.message || 'No se pudo completar.', 'error');
  }
}

async function copiar() {
  const input = $('c-url');
  try {
    await navigator.clipboard.writeText(input.value);
  } catch (e) {
    input.select();
    document.execCommand('copy');
  }
  toast('Enlace copiado', 'ok');
}

export function iniciarCompartir() {
  $('compartir-cerrar').addEventListener('click', cerrarCompartir);
  $('modal-compartir').addEventListener('click', (e) => {
    if (e.target === $('modal-compartir')) cerrarCompartir();
  });
}
