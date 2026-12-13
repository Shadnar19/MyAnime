// =====================================================
// BASE DE DATOS: CRUD sobre animes_favoritos (protegido con RLS)
// + enlace de lista pública
// =====================================================
import { db, TABLA } from './config.js';
import { hoy } from './utils.js';

// Leer: gracias a RLS solo llegan los animes del usuario conectado
export async function cargar() {
  const { data, error } = await db
    .from(TABLA)
    .select('*')
    .order('creado_en', { ascending: false });
  if (error) throw error;
  return data;
}

// Crear
export async function guardar(anime, estado, miNota = null) {
  const total = anime.episodios || null;
  const completado = estado === 'completado';
  const { error } = await db.from(TABLA).insert([{
    titulo: anime.titulo,
    anilist_id: anime.anilist_id,
    imagen: anime.imagen,
    puntuacion: anime.puntuacion,
    sinopsis: anime.sinopsis,
    generos: anime.generos,
    extra: anime.extra,
    episodios: total,
    episodio_actual: completado && total ? total : 0,
    fecha_fin: completado ? hoy() : null,
    estado,
    mi_puntuacion: miNota
  }]);
  if (error) {
    if (error.code === '23505') throw new Error('Ya tienes este anime en tu lista.');
    throw error;
  }
}

// Actualizar cualquier campo (estado, nota, episodio, fecha, notas, favorito...)
export async function actualizar(id, campos) {
  const { error } = await db.from(TABLA).update(campos).eq('id', id);
  if (error) throw error;
}

// Borrar
export async function borrar(id) {
  const { error } = await db.from(TABLA).delete().eq('id', id);
  if (error) throw error;
}

// ---------- Lista pública ----------
export async function miEnlace() {
  const { data, error } = await db.from('listas_publicas').select('*').maybeSingle();
  if (error) throw error;
  return data;
}

export async function crearEnlace() {
  const { data, error } = await db.from('listas_publicas').insert([{}]).select().single();
  if (error) throw error;
  return data;
}

export async function actualizarEnlace(userId, campos) {
  const { data, error } = await db.from('listas_publicas').update(campos).eq('user_id', userId).select().single();
  if (error) throw error;
  return data;
}

// Lectura pública (no necesita sesión): usa una función SQL que solo devuelve datos básicos
export async function listaPublica(token) {
  const { data, error } = await db.rpc('lista_publica', { p_token: token });
  if (error) throw error;
  return data || [];
}
