// =====================================================
// ESTADO compartido de la aplicación
// =====================================================
export const S = {
  usuario: null,        // usuario logueado (null = invitado)
  misAnimes: [],        // filas guardadas en Supabase
  mapa: new Map(),      // clave -> anime (para abrir la ficha al hacer clic)

  // Filtros de "Mi lista"
  filtro: 'todos',      // estado
  busqueda: '',         // texto del buscador interno
  orden: 'reciente',
  soloFav: false,
  generoFiltro: null,

  // Lista pública (enlace compartido)
  filtroPub: 'todos'
};

// Clave única: guardados -> id de la BD; públicos -> _k; API -> id de AniList
export const clave = (o) => o._k || (o.id ? 's' + o.id : 'a' + o.anilist_id);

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
