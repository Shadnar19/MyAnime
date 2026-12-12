// =====================================================
// ESTADO compartido de la aplicación
// =====================================================
export const S = {
  usuario: null,       // usuario logueado (null = invitado)
  misAnimes: [],       // filas guardadas en Supabase
  filtro: 'todos',     // filtro activo en "Mi lista"
  mapa: new Map()      // clave -> anime (para abrir la ficha al hacer clic)
};

// Clave única: los guardados usan su id de la BD, los de la API su id de AniList
export const clave = (o) => (o.id ? 's' + o.id : 'a' + o.anilist_id);

export function registrar(o) {
  S.mapa.set(clave(o), o);
  return o;
}

// Devuelve la fila guardada que corresponde a un anime (o null)
export function buscarGuardado(o) {
  if (!o) return null;
  if (o.id) return S.misAnimes.find((m) => m.id === o.id) || null;
  return S.misAnimes.find((m) => m.anilist_id && m.anilist_id === o.anilist_id) || null;
}
