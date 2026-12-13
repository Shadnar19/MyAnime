// =====================================================
// EXPORTAR tu lista a un archivo CSV (se abre en Excel / Google Sheets)
// =====================================================
import { descargar, hoy } from './utils.js';
import { ESTADOS } from './config.js';

// Una celda CSV: comillas escapadas y protección contra fórmulas (=, +, -, @)
function celda(valor) {
  let t = String(valor ?? '');
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return '"' + t.replace(/"/g, '""') + '"';
}

export function exportarCSV(lista) {
  const cab = ['Título', 'Estado', 'Mi nota', 'Nota AniList', 'Episodio actual', 'Episodios totales',
    'Terminado el', 'Géneros', 'Favorito', 'Mis notas'];
  const filas = lista.map((a) => [
    a.titulo, ESTADOS[a.estado] || a.estado, a.mi_puntuacion ?? '', a.puntuacion ?? '',
    a.episodio_actual ?? 0, a.episodios ?? '', a.fecha_fin ?? '',
    (a.generos || []).join('; '), a.favorito ? 'Sí' : 'No', a.notas ?? ''
  ]);
  // ﻿ = marca UTF-8 para que Excel muestre bien las tildes
  const csv = '﻿' + [cab, ...filas].map((f) => f.map(celda).join(',')).join('\r\n');
  descargar(`mi-lista-myanime-${hoy()}.csv`, csv, 'text/csv;charset=utf-8');
}
