# MyAnime

Web de anime con cuentas (Supabase) y datos reales de AniList.

## Estructura
- `index.html` – la página (solo estructura)
- `css/` – `base.css` (variables y botones), `intro.css`, `layout.css` (cabecera, hero, filas, Mi lista), `componentes.css` (tarjetas, buscador, modal)
- `js/` – `app.js` (arranque), `config.js`, `api.js` (AniList), `auth.js`, `db.js`, `acciones.js` (cambios sobre tu lista), `state.js`, `vistas.js`, `modal.js`, `buscador.js`, `compartir.js`, `exportar.js`, `intro.js`, `utils.js`
- `sql/actualizar-tabla.sql` – ejecutar primero (columnas de la API y permisos)
- `sql/02-novedades-mi-lista.sql` – ejecutar después (episodios, notas, favoritos y lista pública)

## Probar en local
Los módulos JS no funcionan abriendo el archivo con doble clic: usa Live Server de VS Code (o `npx serve`).

## Publicar
`git add . && git commit -m "..." && git push` → Cloudflare Pages se actualiza solo.
