// =====================================================
// API DE ANIME: AniList (GraphQL, gratis y sin clave)
// =====================================================
import { ANILIST_URL } from './config.js';
import { limpiarHTML } from './utils.js';

// Campos que pedimos de cada anime
const FRAGMENTO = `
  fragment F on Media {
    id
    title { romaji english }
    coverImage { extraLarge large }
    bannerImage
    averageScore
    description
    genres
    format
    seasonYear
    episodes
  }
`;

async function consulta(query, variables = {}, signal) {
  const r = await fetch(ANILIST_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal
  });
  if (r.status === 429) throw new Error('Demasiadas peticiones, espera unos segundos.');
  const json = await r.json();
  if (!r.ok || json.errors) throw new Error(json.errors?.[0]?.message || 'Error ' + r.status);
  return json.data;
}

function formato(f) {
  const nombres = { TV: 'TV', TV_SHORT: 'TV corto', MOVIE: 'Película', SPECIAL: 'Especial', OVA: 'OVA', ONA: 'ONA', MUSIC: 'Música' };
  return nombres[f] || '';
}

// Convierte un anime de AniList a nuestro formato (el mismo que se guarda en Supabase)
function normalizar(m) {
  return {
    anilist_id: m.id,
    titulo: m.title.english || m.title.romaji,
    imagen: m.coverImage?.extraLarge || m.coverImage?.large || '',
    banner: m.bannerImage || '',
    puntuacion: m.averageScore != null ? Math.round(m.averageScore) / 10 : null, // 0-100 -> 0-10
    sinopsis: limpiarHTML(m.description) || 'Sin sinopsis disponible.',
    generos: m.genres || [],
    episodios: m.episodes ?? null,
    extra: [formato(m.format), m.seasonYear, m.episodes ? m.episodes + ' ep.' : null].filter(Boolean).join(' · ')
  };
}

// Datos de la portada: 3 listas en UNA sola petición
export async function portada() {
  const query = `
    query {
      trending: Page(perPage: 20) {
        media(type: ANIME, status: RELEASING, sort: TRENDING_DESC, isAdult: false) { ...F }
      }
      populares: Page(perPage: 20) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ...F }
      }
      top: Page(perPage: 20) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false, popularity_greater: 50000) { ...F }
      }
    }
    ${FRAGMENTO}
  `;
  const d = await consulta(query);
  return {
    trending: d.trending.media.map(normalizar),
    populares: d.populares.media.map(normalizar),
    top: d.top.media.map(normalizar)
  };
}

// Búsqueda por nombre
export async function buscar(texto, signal) {
  const query = `
    query ($q: String) {
      Page(perPage: 8) {
        media(search: $q, type: ANIME, isAdult: false, sort: SEARCH_MATCH) { ...F }
      }
    }
    ${FRAGMENTO}
  `;
  const d = await consulta(query, { q: texto }, signal);
  return d.Page.media.map(normalizar);
}
