// =====================================================
// CONFIGURACIÓN: claves, URLs y constantes
// =====================================================
export const SUPABASE_URL = 'https://fslqmufsaqggmrlsidpp.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_nyLfzwxfKzmOjH1yBVrrDQ_5oJcwh-w';

// "supabase" lo carga el <script> del CDN en index.html
export const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

export const ANILIST_URL = 'https://graphql.anilist.co';

export const TABLA = 'animes_favoritos';

export const ESTADOS = {
  viendo: 'Viendo',
  pendiente: 'Pendiente',
  completado: 'Completado'
};
