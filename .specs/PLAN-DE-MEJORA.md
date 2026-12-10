# Visualmind — Plan de mejora

| Campo | Valor |
|---|---|
| Fecha | 2026-12-10 |
| Objetivo | Que la web en vivo sea igual al proyecto, revivir el backend gratis y ordenar las mejoras |
| Requisitos | Ver `.specs/SRS-Visualmind.md` (cada tarea cita su RF/RNF) |

---

## 1. Diagnóstico: por qué la web en vivo no se parece al proyecto

Comprobado el 2026-12-10 en Vercel y en el código de `main`:

| # | Hallazgo | Efecto en la web |
|---|---|---|
| D-1 | Vercel publica el último `main` (commit `3094e4c`, PR #3). **El código en vivo está al día.** | — |
| D-2 | `VITE_API_URL` apunta a `visualmind-production.up.railway.app`, que ya no responde (la prueba de Railway venció). | Al cargar, `main.jsx` consulta `/health`, falla y la tienda entra en **modo catálogo**. |
| D-3 | El modo catálogo usa los datos de `frontend/src/demo/mockBackend.js`: 24 camisetas de ejemplo con stock inventado (S 4, M 8, L 6, XL 3). | Sin cuentas, sin panel admin, sin boletín. Los pedidos solo terminan en un mensaje de WhatsApp. **Por eso se ve distinto.** |
| D-4 | En Vercel solo existe `VITE_API_URL`. Faltan `VITE_YAPPY_NUMBER`, `VITE_BANK_*` y las redes sociales. `VITE_WHATSAPP_NUMBER` usa un número escrito en el código. | El checkout no muestra datos de Yappy ni del banco, y el pie no muestra redes. |
| D-5 | Una BD nueva en Neon empieza **vacía**. | Al revivir el backend la tienda pasa de mostrar 24 productos de ejemplo a mostrar **cero**, hasta que se carguen los productos reales. |
| D-6 | Render gratis se duerme a los 15 min y tarda ~50 s en despertar, pero `main.jsx` espera solo **4 s** y axios **10 s**. | Aunque el backend esté vivo, la primera visita tras un rato sin tráfico cae en modo catálogo. |
| D-7 | El catálogo tiene diseños de marcas y personajes con derechos (Messi, One Piece, Jujutsu Kaisen, Snoopy, Garfield, Tom & Jerry, Hollow Knight, Dandadan…). | Riesgo de reclamos de propiedad intelectual y de rechazo de anuncios en Meta. |
| D-8 | Vercel Hobby (gratis) no permite uso comercial. | Riesgo de suspensión cuando la tienda venda. |

---

## 2. Fase 0 — Revivir el backend (gratis)

**Decisión (2026-12-10): por ahora el backend corre en una PC** con un túnel de Cloudflare y la BD en Neon.
Pasos: `SERVIDOR-PC.md` (Neon → `.env` → `npm run db:seed` → `SERVIDOR-PC.bat` → `VITE_API_URL` en Vercel).
Cuando se quiera pasar a la nube, se siguen los pasos de abajo (Render) y solo cambia `VITE_API_URL`: los datos ya están en Neon.

Orden para la nube: **Neon → Render → Vercel → Probar.** Nada de lo de las fases siguientes se verá hasta terminar esta.

### Paso 1 — Neon (base de datos)
1. neon.com → entrar con GitHub (cuenta Ruicki).
2. **Create project** → nombre `visualmind`, región **AWS US East 1 (N. Virginia)**, Postgres por defecto.
3. **Connect** → copia la cadena **Pooled connection** (`postgresql://...-pooler...neon.tech/neondb?sslmode=require`). Guárdala en un lugar privado; nunca la pegues en un chat.
4. No crees tablas: `schema.sql` se aplica solo al arrancar el backend.

> Ya existe un proyecto Neon `neon-violet-chair` (creado vía Vercel, ~33 MB). Antes de borrarlo, revisa en **Tables** si tiene productos o pedidos viejos que quieras conservar. El plan gratis permite varios proyectos.

### Paso 2 — Render (backend)
1. render.com → entrar con GitHub → **New → Blueprint** → repo `Ruicki/Visualmind`.
   Render lee `render.yaml`: servicio `visualmind-api`, plan Free, región Virginia, carpeta `backend`, health check `/api/health`. `JWT_SECRET` se genera solo.
2. Rellena las variables que pide:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La cadena *Pooled* de Neon |
| `ALLOWED_ORIGINS` | `https://visualmind-one.vercel.app` (sin `/` final) |
| `FRONTEND_URL` | `https://visualmind-one.vercel.app` |
| `ADMIN_EMAIL` | Tu correo de admin |
| `ADMIN_PASSWORD` | Contraseña **nueva, nunca usada**: 12+ caracteres con letras y números. Las viejas están en el historial público del repo. |

3. **Apply** → espera el primer deploy (3–5 min).
4. Abre `https://visualmind-api.onrender.com/api/health` (o la URL que te asigne Render) → debe decir `"status":"ok"`.
5. Anota la URL del servicio: la necesitas en el Paso 3.

*Plan B sin Blueprint:* New → Web Service, Root Directory `backend`, Build `npm ci`, Start `node src/server.js`, Instance Free, Health Check Path `/api/health`, y las mismas variables más `NODE_ENV=production` y `JWT_SECRET` (genera una con `openssl rand -hex 32`).

### Paso 3 — Vercel (conectar la web)
1. Proyecto `visualmind` → **Settings → Environment Variables** → edita `VITE_API_URL` = `https://<tu-servicio>.onrender.com/api` (con `/api` al final).
2. Aprovecha para añadir: `VITE_WHATSAPP_NUMBER`, `VITE_YAPPY_NUMBER`, `VITE_BANK_NAME`, `VITE_BANK_ACCOUNT_TYPE`, `VITE_BANK_ACCOUNT`, `VITE_BANK_HOLDER`, `VITE_INSTAGRAM_URL`, `VITE_TIKTOK_URL`, `VITE_FACEBOOK_URL` (soluciona D-4).
3. **Deployments → Redeploy** del último deploy de producción. Las `VITE_*` se leen al compilar, así que sin redeploy no cambian.

### Paso 4 — Probar
- [ ] `/api/health` → `ok`.
- [ ] Mantener Render despierto (D-6): en cron-job.org o UptimeRobot (gratis), crea un monitor a `https://<tu-servicio>.onrender.com/api/health` cada 10 min. Un solo servicio encendido todo el mes cabe en las 750 h gratis de Render.
- [ ] Abrir la tienda: ya **no** debe salir el aviso de modo catálogo. La tienda estará vacía (D-5), así que eso es lo esperado.
- [ ] Entrar a `/admin` con `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- [ ] Crear 1 producto con foto y tallas → se ve en la tienda.
- [ ] Pedido de prueba como invitado → aparece en `/admin/orders` → marcarlo **Cancelado** (devuelve el stock).
- [ ] En Render → **Manual Deploy** → la foto del producto **sigue** viéndose (se guarda en Neon).

---

## 3. Fase 1 — Que la tienda en vivo sea la tienda real (código)

| Tarea | Por qué | Esfuerzo | Req. |
|---|---|---|---|
| ~~**1.1 Script para cargar el catálogo real**~~ ✅ `npm run db:seed` (stock 0 o `--stock N`, sin duplicar, con la temporada de ejemplo y destacados). Pendiente: opción para excluir diseños con marcas (Fase 2). | Resuelve D-5 sin cargar 24 productos a mano. | Bajo | RF-47 |
| ~~**1.5 Venta solo por WhatsApp**~~ ✅ método "Coordinar por WhatsApp" (por defecto) y métodos configurables con `VITE_PAYMENT_METHODS`. | Pedido del dueño: vender por WhatsApp hasta integrar pagos. | Bajo | RF-24, RF-24b |
| **1.2 Arranque tolerante al cold start**: mostrar el modo catálogo de inmediato, pero seguir intentando `/health` en segundo plano; cuando el backend despierte, pasar a la tienda real (o mostrar "Tienda actualizada — recargar") antes de que el cliente llegue al checkout. Subir el timeout de axios a 60 s. | Resuelve D-6 aunque falle el monitor. | Medio | RNF-03 |
| **1.3 Aviso visible del modo catálogo** en la barra superior (solo texto discreto) y en el login del admin ("el servidor está despertando, intenta en 1 min"). | Hoy no se distingue a simple vista si la tienda es real o de ejemplo. | Bajo | RNF-03 |
| **1.4 Stock real en el modo catálogo**: que el catálogo integrado se genere desde la BD (exportar un JSON en cada build o desde el admin) en vez de datos inventados. | Que el modo catálogo y la tienda real muestren lo mismo. | Medio | RNF-04 |

## 3b. Fase 1b — Panel, incongruencias y celular ✅

Pedido del dueño: *"mejora el panel, corrige todas las incongruencias, rescala la página y refactoriza el proyecto"*. "Rescalar" se tomó como **adaptar a celular y tablet** (RNF-15). Auditoría hecha con capturas de cada página a 1440 px y en un iPhone (390 px), con el catálogo de ejemplo y 6 pedidos de prueba.

**Encontrado y corregido**

| # | Dónde | Problema | Arreglo |
|---|---|---|---|
| A-1 | Panel en celular | Menú lateral fijo de 260 px: el contenido quedaba cortado e inutilizable | Menú como cajón con botón ☰, rejillas que se apilan, modales a pantalla completa (RF-49) |
| A-2 | Cabecera del panel | Decía "Dashboard" en Categorías, Colecciones, Destacados y Campañas; avatar vacío; "Usuario Admin" | Título según la sección; inicial del correo en el avatar; nombre real o "Administrador" |
| A-3 | Rutas | `/admin/campaigns` duplicaba Eventos; Categorías/Colecciones/Destacados existían como páginas sueltas sin menú | Redirigen a su sección; la pestaña del catálogo va en la URL (RF-49b) |
| A-4 | Estilos | Modales y formularios dependían de un `<style>` dentro de Productos: Campañas abierta directo salía sin estilos | Todo en `pages/admin/admin.css`, cargado una vez por el layout |
| A-5 | Categorías | Todas decían "0 productos": los productos del seed guardaban el nombre ("Anime") y el panel buscaba el slug ("anime"); renombrar una categoría dejaba productos huérfanos | Slug como valor único (migración idempotente en `schema.sql`, seed con slugs), comparación tolerante (`utils/categories.js`), renombrar mueve los productos |
| A-6 | Dashboard | "Clientes 0" con pedidos de invitados; columna Cliente vacía; stock bajo sin nombres (un color NULL anulaba el título) y con umbral de 10; selector 7/30 días que no hacía nada; gráfico de un solo punto | Clientes = cuentas + invitados; nombre del envío; `concat_ws` y umbral 3 (`LOW_STOCK_THRESHOLD`); periodo real; serie con días en 0 en hora de Panamá |
| A-7 | Productos | Columna Subcategoría con pastillas vacías, "SKU: N/A" en todo, estados en inglés (Published/Draft), precio verde neón, categorías inventadas de una plantilla (Música, Gaming…) | Franquicia en el seed, SKU solo si existe, estados en español con color, búsqueda por categoría/franquicia/SKU |
| A-8 | Campañas | Solo la fecha de inicio; "Activa" aunque ya hubiera vencido; botón "Expirar Obsoletos" casi invisible | Rango de fechas, tipo (Temporada/Campaña), estado real (Programada/Activa/Vencida/Inactiva), botón visible |
| A-9 | Colores | Acentos azules en Ajustes y botones de editar; texto blanco sobre botón mostaza en Pedidos | Acento de la marca (`--primary`, `--on-primary`) |
| A-10 | Tienda en celular | Las secciones "Piezas de Autor" y "Explora el Catálogo" pegaban el texto al borde; título de la colección destacada oscuro sobre foto oscura; Shop sin título y con categorías de respaldo inventadas | Márgenes del `.container`; textos sobre foto en blanco fijo; título "La Colección"; nombres reales de categoría ("Panamá") |

**Refactor hecho**: cabecera común `AdminPageHeader`; `formatMoney` compartido (`utils/pricing.js`); código muerto eliminado (`AdminSubcategoriesSection.jsx`, `subcategoryController.js`, `subcategoryRoutes.js`, que nunca se montaban, y estados sin uso en Productos); tests nuevos de categorías.

**Pendiente (refactor más grande, proponer antes de hacerlo)**
- Partir `AdminProducts.jsx` (~1100 líneas) en tabla, formulario y pestañas del formulario.
- Pasar a clases de `admin.css` los estilos en línea que quedan en Campañas, Colecciones y Destacados.
- Vista de tarjetas (en vez de tabla con scroll) para Productos y Pedidos en el celular.
- Barra superior de la tienda en celular: 6 íconos + menú se ven apretados; mover idioma y tema al menú ☰.

## 4. Fase 2 — Marca y legal (decidir con tu primo antes de pagar publicidad)

| Opción | Riesgo | Comentario |
|---|---|---|
| A. Seguir vendiendo fan-art de marcas | Alto | Meta puede rechazar anuncios o cerrar la cuenta comercial. Los dueños de Messi, Toei (One Piece), Peanuts (Snoopy), etc. pueden reclamar. |
| B. **Separar**: anunciar solo diseños propios (Fiestas Patrias, Smile Every Day, temporadas originales) y dejar el fan-art sin publicidad paga | Medio | Es el camino más rápido. Hoy `Draft` oculta un producto de la tienda **y** del feed a la vez; falta poder mostrarlo en la tienda sin enviarlo al feed de Meta (tarea abajo). |
| C. Licencias oficiales o colaboraciones con artistas locales | Bajo | Más caro y lento, pero da una marca defendible. |

Tareas: inventario de diseños propios vs. de terceros, campo/etiqueta "diseño propio" para filtrar el feed de Meta (`/api/feeds/catalog.csv`), y revisar las páginas legales (`/info/*`).

## 5. Fase 3 — Listo para vender

1. Hoy: venta coordinada por WhatsApp. Después: integrar cobro con tarjeta y Yappy con confirmación automática (RF-24c) y activar más métodos con `VITE_PAYMENT_METHODS`.
2. Dominio propio (p. ej. `visualmind.com.pa` o `.shop`): mejora la confianza y sirve para salir de Vercel Hobby si hace falta (D-8). Al cambiarlo, actualiza `ALLOWED_ORIGINS`, `FRONTEND_URL` y `VITE_SITE_URL`.
3. Frontend con uso comercial permitido: Render Static Site o Cloudflare Pages (gratis), o Vercel Pro.
4. Meta: píxel (`VITE_META_PIXEL_ID`) + catálogo por feed (solo diseños aprobados en Fase 2).
5. Cuándo pagar infraestructura: cuando el cold start cueste ventas, o con ~20+ pedidos/mes, pasar el backend a Render Starter (~$7/mes) o Railway Hobby ($5/mes). El código no cambia; solo `VITE_API_URL` y un `pg_dump`/`pg_restore`.

## 6. Ideas de mejora (después de vender)

**Finanzas y operación**
- **Costo y margen por producto**: añadir costo unitario (camiseta + DTF + empaque) y mostrar margen bruto por producto y por mes en el dashboard.
- **Punto de equilibrio**: con los costos fijos (dominio, publicidad, hosting) el dashboard dice cuántas camisetas al mes cubren los gastos.
- **Reporte mensual** (CSV ya existe): sumar cancelaciones, ticket promedio, tallas más vendidas y productos sin rotación.
- **Alertas de stock bajo** por talla en el admin.

**Ventas**
- Cupones de descuento (lanzamientos, influencers) con límite de usos y medición por código.
- Pre-orden con anticipo para diseños nuevos: vender antes de imprimir y reducir inventario muerto.
- Reseñas con foto de clientes.
- Paquetes (2 camisetas por $X) y "completa el look".

**Marketing**
- Página por temporada (Halloween, Fiestas Patrias, San Valentín) reutilizando campañas.
- Botón "Avísame cuando vuelva" para tallas agotadas (lista por WhatsApp o email).
- UTM + píxel para saber qué anuncio trae cada venta.

**Técnicas**
- Tests de integración del backend contra una BD real (hoy solo hay unitarios).
- Copias de seguridad: Neon guarda historial corto; exportar `pg_dump` mensual a Drive.
- Imágenes fuera de la BD (Cloudflare R2/Cloudinary) cuando Neon se acerque a 0.5 GB.

---

## 7. Orden sugerido

```
Semana 1  Fase 0 (pasos 1–4)  →  1.1 cargar catálogo  →  decisión de marca (Fase 2)
Semana 2  1.2 + 1.3 cold start  →  Fase 3.1 compra real con Yappy
Semana 3  Fase 3.2–3.4 dominio, hosting comercial, Meta
Después   Ideas de la sección 6 según ventas
```

> Cada tarea de código se registra antes en el SRS (regla de `CLAUDE.md`).
