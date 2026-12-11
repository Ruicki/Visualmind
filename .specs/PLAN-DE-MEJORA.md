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
| ~~**1.2 Arranque tolerante al cold start**~~ ✅ el modo catálogo sigue probando `/health` en segundo plano y, cuando el backend despierta, avisa y pasa a la tienda real en la siguiente navegación (nunca en el checkout) sin perder el carrito. Timeout de axios a 60 s. | Resuelve D-6 aunque falle el monitor. | Medio | RNF-03 |
| ~~**1.3 Aviso visible del modo catálogo**~~ ✅ etiqueta discreta "Catálogo" en toda la tienda y aviso en el login. | Hoy no se distingue a simple vista si la tienda es real o de ejemplo. | Bajo | RNF-03 |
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

**Refactor grande (aprobado para el hito 2)**
- ~~Partir `AdminProducts.jsx` (~1100 líneas)~~ ✅ quedó en 175 líneas; tabla, formulario y pestañas en `pages/admin/products/`, con la lógica pura y la validación testeadas (`productForm.js`). De paso: campo de descripción (no existía), botón "Tallas S–XL", errores dentro del formulario en vez de `alert`, solo fotos JPEG/PNG/WebP (como el servidor), "Nueva llegada" ahora sí pone la etiqueta NEW y el interruptor "Producto destacado", que no hacía nada, se cambió por una nota que lleva a Catálogo → Destacados.
- ~~Vista de tarjetas para Productos y Pedidos en el celular~~ ✅ por debajo de 720 px.
- ~~Barra superior de la tienda en celular~~ ✅ idioma y tema pasaron al menú ☰. Arreglado además un error real: en el celular, tocar un enlace del menú lo cerraba sin navegar.
- Pendiente: pasar a clases de `admin.css` los estilos en línea que quedan en Campañas, Colecciones, Destacados y el detalle del pedido (no afecta al uso).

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

## 7. Estado y proyección

### Estado al 2026-12-11

Comprobado contra el SRS y contra Vercel. **El código va adelantado; lo que falta es sobre todo ponerlo en marcha.** La web en vivo sigue en `main` (PR #3) y en modo catálogo: `VITE_API_URL` apunta a Railway (sin cambios desde abril) y es la única variable en Vercel. Lo hecho en la rama `claude/happy-bardeen-7ts9cy` aún no está en `main` (pull request abierto para pasarlo).

| Área | Estado | Detalle |
|---|---|---|
| Tienda (catálogo, carrito, compra como invitado, pedido por WhatsApp) | ✅ | Probada en escritorio y celular |
| Panel de admin (5 secciones, dashboard, celular) | ✅ en la rama | Falta pasarlo a `main` |
| Backend + BD (Neon) | 🟡 | Código listo y probado; no está encendido en ningún lado |
| Web en vivo (Vercel) | 🟡 | Modo catálogo con productos de ejemplo; sin cuentas ni panel |
| Datos de cobro y redes en Vercel | ⬜ | Faltan WhatsApp, Yappy, banco, Instagram/TikTok |
| Tienda tolerante al backend dormido o apagado (RF-51, RF-52, RNF-03) | ✅ en la rama | Probado de punta a punta: catálogo → backend despierta → tienda real con el mismo carrito |
| Respaldo de la BD (RNF-12) | ✅ en la rama | `npm run db:backup`; restauración probada idéntica (ver `SERVIDOR-PC.md`) |
| Contraseña de admin nueva | ⬜ | Se pone al encender el backend |
| Marca y legal (RF-05, RNF-13) | 🟡 | Interruptor "No anunciar en Meta/Google" listo (RF-05); falta la decisión con el primo |
| Pagos con tarjeta/Yappy (RF-24c) | ⬜ | Después de WhatsApp |
| Dominio, hosting comercial, Meta | ⬜ | El código del píxel y del feed ya está |
| Refactor grande (§3b, 4 puntos) | ✅ 3 de 4 | Falta solo mover estilos en línea de 3 páginas |
| Cupones (RF-16), margen por producto (RF-48) | ⬜ | Después de vender |

En números: 36 de 39 requisitos funcionales hechos (92 %) y 13 de 15 no funcionales completos. Lo que queda de código es de enero en adelante: pagos integrados (RF-24c), cupones (RF-16) y margen por producto (RF-48); RNF-05 y RNF-13 dependen de decisiones.

**Avance**: el código de los hitos 2 y 3 quedó listo el 11 de diciembre, una semana antes de lo previsto. Lo que separa a la tienda de vender de verdad es el hito 1 (pasos del dueño).

### Proyección por hitos

Objetivo: vender por WhatsApp **antes de Navidad** y dejar lo grande para enero.

| Hito | Fechas | Qué incluye | Dueño | Claude |
|---|---|---|---|---|
| **1. Tienda real en línea** | 10 – 13 dic | PR de la rama a `main`; Neon; backend en la PC (`SERVIDOR-PC.bat`); `npm run db:seed`; `VITE_API_URL` y datos de cobro en Vercel; redeploy; pedido de prueba (checklist del Paso 4) | ~2 h: cuentas, contraseñas, variables | PR y acompañamiento |
| **2. Tienda robusta** | 14 – 18 dic | RF-51/52 (si el backend duerme o se apaga, la tienda sigue vendiendo por WhatsApp y vuelve sola); timeout de 60 s; respaldo de la BD; refactor del panel (tarjetas en celular, partir Productos, barra de la tienda) | Probar en el celular | 2–3 sesiones |
| **3. Decisión de marca** | antes del 18 dic (en paralelo) | Qué diseños se anuncian; campo "excluir del feed" (RF-05) | Hablar con el primo; listar diseños propios | 1 sesión |
| — Navidad | 19 dic – 3 ene | Solo vender; no tocar código salvo errores | Atender pedidos | Arreglos urgentes |
| **4. Venta seria** | 4 – 15 ene 2027 | Dominio propio; frontend con uso comercial (Cloudflare Pages gratis); píxel y catálogo de Meta (§5.2–5.4) | Comprar dominio, cuentas de Meta | 1–2 sesiones |
| **5. Pagos integrados** | ene – feb 2027 | Yappy/tarjeta con confirmación automática (RF-24c) | Trámite con el banco o la pasarela (el plazo lo pone el banco) | 2–3 sesiones con credenciales |
| **6. Finanzas del negocio** | feb 2027 → | Costo y margen por producto (RF-48), punto de equilibrio, cupones (RF-16) | Costos reales (camiseta, DTF, empaque) | 2–3 sesiones |

Con este ritmo la tienda vende de verdad desde el 13 de diciembre, queda robusta antes de Navidad y el plan completo (pagos y dominio) cierra hacia **mediados de febrero de 2027** si el banco no se demora.

**Costos**: $0 hasta el hito 4; ahí entra el dominio (anual). Backend pago (~$5–7/mes, §5.5) solo con ~20+ pedidos/mes o si el cold start cuesta ventas.

**Riesgo principal**: con el backend en la PC, la tienda solo es "real" mientras la PC está encendida; por eso el hito 2 va antes de Navidad.

> Cada tarea de código se registra antes en el SRS (regla de `CLAUDE.md`).
