// =====================================================
// BASE DE DATOS: CRUD sobre animes_favoritos (protegido con RLS)
// =====================================================
import { db, TABLA } from './config.js';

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
  const { error } = await db.from(TABLA).insert([{
    titulo: anime.titulo,
    anilist_id: anime.anilist_id,
    imagen: anime.imagen,
    puntuacion: anime.puntuacion,
    sinopsis: anime.sinopsis,
    generos: anime.generos,
    extra: anime.extra,
    estado,
    mi_puntuacion: miNota
  }]);
  if (error) {
    if (error.code === '23505') throw new Error('Ya tienes este anime en tu lista.');
    throw error;
  }
}

// Actualizar el estado
export async function cambiarEstado(id, estado) {
  const { error } = await db.from(TABLA).update({ estado }).eq('id', id);
  if (error) throw error;
}

// Actualizar tu puntuación personal (1-10, o null para quitarla)
export async function cambiarNota(id, nota) {
  const { error } = await db.from(TABLA).update({ mi_puntuacion: nota }).eq('id', id);
  if (error) throw error;
}

// Borrar
export async function borrar(id) {
  const { error } = await db.from(TABLA).delete().eq('id', id);
  if (error) throw error;
}
