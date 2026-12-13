// =====================================================
// ACCIONES sobre animes guardados (las usan la ficha y las tarjetas)
// Todas guardan en Supabase y recargan la lista.
// =====================================================
import { S } from './state.js';
import * as DB from './db.js';
import { avisarCambioLista, hoy, totalEpisodios } from './utils.js';

export async function recargar() {
  S.misAnimes = await DB.cargar();
  avisarCambioLista();
}

// Cambiar estado. Al completar: fecha de fin = hoy y episodios al máximo.
export async function cambiarEstado(fila, nuevo) {
  const campos = { estado: nuevo };
  if (nuevo === 'completado') {
    campos.fecha_fin = fila.fecha_fin || hoy();
    const total = totalEpisodios(fila);
    if (total) campos.episodio_actual = total;
  } else {
    campos.fecha_fin = null;
  }
  await DB.actualizar(fila.id, campos);
  await recargar();
}

// +1 episodio. Si llega al último, el anime pasa a "Completado".
export async function sumarEpisodio(fila) {
  const total = totalEpisodios(fila);
  const nuevo = (fila.episodio_actual || 0) + 1;
  if (total && nuevo >= total) return cambiarEstado(fila, 'completado');
  await DB.actualizar(fila.id, { episodio_actual: nuevo });
  await recargar();
}

export async function fijarEpisodio(fila, n) {
  const total = totalEpisodios(fila);
  let valor = Math.max(0, parseInt(n, 10) || 0);
  if (total) valor = Math.min(valor, total);
  if (total && valor >= total && fila.estado !== 'completado') return cambiarEstado(fila, 'completado');
  const campos = { episodio_actual: valor };
  // Si estaba completado y retrocedes, vuelve a "Viendo"
  if (fila.estado === 'completado' && total && valor < total) {
    campos.estado = 'viendo';
    campos.fecha_fin = null;
  }
  await DB.actualizar(fila.id, campos);
  await recargar();
}

export async function alternarFavorito(fila) {
  await DB.actualizar(fila.id, { favorito: !fila.favorito });
  await recargar();
}

export async function cambiarNota(fila, nota) {
  await DB.actualizar(fila.id, { mi_puntuacion: nota });
  await recargar();
}

export async function cambiarFechaFin(fila, fecha) {
  await DB.actualizar(fila.id, { fecha_fin: fecha || null });
  await recargar();
}

export async function cambiarNotas(fila, texto) {
  await DB.actualizar(fila.id, { notas: (texto || '').trim().slice(0, 1000) || null });
  await recargar();
}
