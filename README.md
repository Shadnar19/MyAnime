# MyAnime

Web de anime con cuentas (Supabase) y datos reales de AniList.

## Estructura
- `index.html` – la página (solo estructura)
- `css/` – `base.css` (variables y botones), `intro.css`, `layout.css` (cabecera, hero, filas, Mi lista), `componentes.css` (tarjetas, buscador, modal)
- `js/` – `app.js` (arranque), `config.js`, `api.js` (AniList), `auth.js`, `db.js`, `state.js`, `vistas.js`, `modal.js`, `buscador.js`, `intro.js`, `utils.js`
- `sql/actualizar-tabla.sql` – ejecutar una vez en Supabase

## Probar en local
Los módulos JS no funcionan abriendo el archivo con doble clic: usa Live Server de VS Code (o `npx serve`).

## Publicar
`git add . && git commit -m "..." && git push` → Cloudflare Pages se actualiza solo.
