# Visualmind — E-commerce de Ropa Premium

## Stack
- **Frontend**: React 19 + Vite 7 + React Router 7
- **Backend**: Express 5 + PostgreSQL (pg) + JWT
- **Testing**: Vitest 4 + fast-check (property-based) + jsdom
- **Deploy**: Frontend → Vercel, Backend → Railway (nixpacks.toml)

## Comandos clave

### Desarrollo local
```
DEV.bat                  # Inicia backend (:5000) y frontend (:5173) en ventanas separadas
SERVIDOR-PC.bat          # Backend en producción en esta PC + túnel Cloudflare (ver SERVIDOR-PC.md)
cd backend && npm run db:seed -- --stock 5   # Carga el catálogo inicial (catalogData.js) en la BD; idempotente
cd backend && npm run db:backup -- --out <carpeta>   # Respaldo de la BD (JSON comprimido, sin pg_dump); ver SERVIDOR-PC.md
cd backend && npm run db:restore -- <archivo> --force # Restaura un respaldo (borra lo que haya en la BD)
cd backend && npm run dev    # Backend con nodemon
cd frontend && npm run dev   # Frontend con Vite (host: true)
```

### Testing
```
cd backend && npm test       # Tests del backend (Vitest)
cd frontend && npx vitest    # Tests del frontend (Vitest)
```
Tests usan **property-based testing** con `fast-check`. Busca lógica pura extraída de componentes/controladores.

### Lint
```
cd frontend && npm run lint  # ESLint (frontend only)
```
Sin typecheck ni prettier configurados.

## Estructura del proyecto
```
visualmind/
├── backend/                  # Express API (:5000)
│   ├── src/server.js         # Entrypoint — monta rutas, init DB, health check
│   ├── src/config/db.js      # Pool PostgreSQL con reintentos (5 intentos, 3s delay)
│   ├── routes/               # 11 routers (auth, products, orders, admin, campaigns, categories, etc.)
│   ├── controllers/          # Lógica por recurso
│   ├── middleware/            # authMiddleware (JWT), uploadMiddleware (multer)
│   ├── services/             # orderPricing (precios), orderExpiry (stock y vencimiento de pedidos),
│   │                         # eventService (campañas vencidas), csv, storefront (compartir y catálogo),
│   │                         # dbBackup (respaldo/restauración, lógica pura)
│   ├── schema.sql            # DDL idempotente, se aplica en cada arranque
│   ├── scripts/init_prod_db.js  # Aplica el esquema contra DATABASE_URL a mano
│   ├── tests/                # campaigns, orderPricing, csv, storefront, dbBackup
│   └── uploads/              # Imágenes subidas (statiqo via /uploads)
├── frontend/                 # React SPA (:5173)
│   ├── vite.config.js        # Proxy /api → :5000, /uploads → :5000
│   ├── src/main.jsx          # Entrypoint — React 19 StrictMode
│   ├── src/App.jsx           # Router + providers (Theme → Auth → Wishlist → Cart)
│   ├── src/pages/            # públicas + admin (bajo /admin: layout, 5 secciones, admin.css, AdminPageHeader;
│   │                         # el formulario y la lista de productos están en admin/products/)
│   ├── src/components/       # Navbar, Footer, Cart (drawer), Hero, etc.
│   ├── src/context/          # 5 contextos (Auth, Cart, Wishlist, Theme, Language)
│   └── src/api/axiosConfig.js  # Axios instance con JWT interceptor (timeout 60 s por el cold start)
├── render.yaml               # Blueprint de Render (backend gratis)
├── SERVIDOR-PC.md / .bat     # Backend en una PC con túnel (etapa actual) y lanzador
├── DEPLOY.md                 # Guía de deploy (Render + Neon gratis, o Railway) + Vercel
├── DEV.bat                   # Lanzador local (Windows)
├── CLAUDE.md                 # Regla: SRS antes de programar funcionalidades grandes
└── .specs/                   # SRS-Visualmind.md (requisitos) y PLAN-DE-MEJORA.md (plan por fases)
```

## Convenciones importantes

- **Admin**: en local (sin `DATABASE_URL`) se crea `visualmind@admin.com` con una contraseña aleatoria mostrada en consola si no hay ningún admin (o la de `ADMIN_PASSWORD` si está en `.env`). No escribir contraseñas en el código. En despliegues el admin se define con `ADMIN_PASSWORD` (+ `ADMIN_EMAIL` opcional); nunca se resetea la contraseña en cada arranque. El registro público siempre crea `customer`.
- **Métodos de pago**: `whatsapp` (coordinar por chat), `yappy`, `transfer`, `cash_on_delivery` (backend `orderPricing.js`, frontend `storeConfig.js` y `mockBackend.js`: mantenerlos iguales). El checkout ofrece los de `VITE_PAYMENT_METHODS` (por defecto solo `whatsapp`, preseleccionado); con `whatsapp`, `OrderSuccess` arma el mensaje con todo el detalle del pedido. `whatsapp` vence como Yappy/transferencia.
- **Catálogo inicial**: `frontend/src/demo/catalogData.js` (datos puros) lo usan `mockBackend.js` (demo y modo catálogo) y `backend/scripts/seed_catalog.js` (`npm run db:seed`), para que ambos muestren lo mismo.
- **Pedidos**: precios, envío y stock los calcula el servidor (los productos no llevan ITBMS: total = subtotal + envío) (`backend/services/orderPricing.js`, configurable con `SHIPPING_COST`/`FREE_SHIPPING_THRESHOLD`; envío gratis por defecto). El frontend usa la misma fórmula (`frontend/src/utils/pricing.js`) con la config de `GET /api/orders/pricing`. Sin descuentos automáticos por estado del producto. Pago manual: `pending → paid → shipped → delivered`; se puede cancelar desde pending o paid (devuelve stock). Las transiciones válidas están en `ORDER_TRANSITIONS` (backend `orderController.js` y frontend `storeConfig.js`, mantenerlas iguales) y cada cambio queda en `order_events`. Los pedidos Yappy/transferencia sin pago vencen a las `PENDING_ORDER_HOURS` (48 h) y devuelven stock; contra entrega no vence. Un cliente puede tener hasta `MAX_PENDING_ORDERS` (3) sin pagar. Si un producto tiene tallas, la talla pedida debe existir y `products.stock` siempre es la suma de sus variantes (`syncProductStock`). El dashboard solo cuenta como venta paid/shipped/delivered.
- **Productos**: al editar, las variantes conservan su ID y el formulario manda `expected_updated_at`; si el producto cambió (p. ej. una venta) el servidor responde 409 `STALE_PRODUCT`. La tienda pública nunca recibe `admin_notes` ni `exclude_from_feed` (`INTERNAL_FIELDS`/`toPublicProduct`) ni productos que no estén `Published`/`Legacy`. `exclude_from_feed` ("No anunciar en Meta/Google") deja el producto en la tienda pero fuera de `catalog.csv`. "Nueva llegada" (`new_arrival`/`is_new`) muestra la etiqueta NEW en `ProductCard`; el carrusel de destacados se arma en Catálogo → Destacados (`featured_product_slots`), no con la columna `featured`. El formulario del admin vive en `pages/admin/products/` (lógica pura y validación en `productForm.js`, con tests); solo acepta fotos JPEG/PNG/WebP como el servidor. Productos y Pedidos se ven como tarjetas por debajo de 720 px (`.admin-mobile-cards`).
- **Sesiones**: `protect` lee el usuario de la BD en cada petición; el rol efectivo es el de la BD y `users.token_version` (campo `tv` del JWT) invalida sesiones. Emails siempre en minúsculas; contraseñas de 8+ caracteres con letras y números.
- **Compra como invitado**: `POST /api/orders` usa `optionalAuth`; sin sesión el pedido queda con `user_id` NULL, exige email válido y el tope de pendientes se cuenta por teléfono/email. Límite de 5 pedidos/hora por IP para invitados.
- **Recuperar contraseña (sin correo)**: el admin genera en Ajustes un enlace de un solo uso (24 h, `POST /api/auth/reset-link`, se guarda solo el hash en `password_resets`) y lo envía por WhatsApp; el cliente lo usa en `/reset-password` (`POST /api/auth/reset-password`), lo que sube `token_version` y cierra sus sesiones.
- **Compartir y catálogo**: `GET /share/p/:id` (fuera de `/api`) devuelve metadatos Open Graph del producto y redirige a la ficha; `GET /api/feeds/catalog.csv` es el feed para Meta Commerce/Google Merchant (`services/storefront.js`). El píxel de Meta (`frontend/src/utils/analytics.js`) solo se activa con `VITE_META_PIXEL_ID`.
- **Panel de admin**: cinco secciones (`/admin`, `/admin/products`, `/admin/events`, `/admin/orders`, `/admin/settings`); el catálogo tiene pestañas en la URL (`/admin/products?seccion=categories|collections|featured`) y las rutas viejas (`/admin/campaigns`, `/admin/categories`…) redirigen ahí (`App.jsx`). Estilos compartidos en `pages/admin/admin.css` (no añadir bloques `<style>` dentro de las páginas) y título de cada página con `AdminPageHeader`. Por debajo de 960 px el menú es un cajón. El dashboard (`GET /api/admin/stats?days=7|30`) cuenta clientes = cuentas + invitados distintos y lista stock bajo por talla (`LOW_STOCK_THRESHOLD`, 3); los días del gráfico van en la hora de `STORE_TIMEZONE` (America/Panama). Si cambias estas reglas, replícalas en `mockBackend.js`.
- **Categorías**: `products.category` guarda el **slug** de la tabla `categories` (`anime`, `panama`); el nombre visible ("Panamá") se resuelve con `utils/categories.js` (`useCategories`, `categoryLabel`, comparación tolerante con `categoryKey`). `schema.sql` convierte al arrancar los productos viejos que guardaban el nombre, y renombrar el slug de una categoría mueve sus productos. `products.sub_category` es la franquicia (Jujutsu Kaisen, One Piece…).
- **Admin del negocio**: `GET /api/admin/reports/sales.csv?from&to` (ventas cobradas) y `/api/admin/reports/newsletter.csv`. Campañas: `/api/campaigns` es la lista pública (solo activas); el admin usa `/api/campaigns/admin`.
- **Tema y colores**: la tienda abre en tema claro (el usuario puede cambiar a oscuro); el panel de admin fuerza `data-theme="dark"`. El acento es el mostaza del logo (`--primary: #ffc820`). Usa siempre tokens: `--text-primary`/`--text-secondary` para texto, `--primary-text` cuando el acento es texto (mostaza oscuro en claro), `--on-primary` para texto sobre botones mostaza y `rgba(var(--tint), a)` para fondos/bordes translúcidos. Nunca `color: 'white'` salvo sobre fotos o fondos de color fijo.
- **i18n**: `LanguageContext` maneja español/inglés. `t(clave, respaldo?)` devuelve el respaldo (o la clave) si falta la traducción; añade toda clave nueva en `es` y `en`.
- **Imágenes**: además del disco se guardan en la tabla `uploaded_files`; `/uploads/*` las sirve desde la BD si faltan en disco. Solo se aceptan JPEG/PNG/WebP verificados por su firma real. Las fotos de `frontend/public/Post` están en WebP (máx. 1600 px).
- **CORS**: Desarrollo permite todo; producción usa `ALLOWED_ORIGINS` (default: localhost:5173)
- **Rate limiting**: Login (10 fallos/15 min por IP+email), Register (5/60 min), Newsletter (5/60 min) — solo en producción. `trust proxy` = `TRUST_PROXY` (1 por defecto, Railway/Render).
- **Seguridad HTTP**: `helmet` en el backend; cabeceras del frontend en `frontend/vercel.json`.
- **Proxy Vite**: `/api/*`, `/uploads/*` y `/share/*` se redirigen a `localhost:5000` en dev
- **Uploads**: Multer guarda en `backend/uploads/`, expuesto estáticamente en `/uploads`
- **Refresh**: Sin refresh manual — Vite HMR para frontend, nodemon para backend
- **Campañas**: Sistema de eventos con `type: campaign|season`, banners, countdown, expiración automática

## Variables de entorno requeridas

### Backend (.env en backend/)
```
PORT=5000
DATABASE_URL=postgresql://...  # Opción cloud (SSL rejectUnauthorized: false)
DB_USER/DB_PASSWORD/DB_HOST/DB_PORT/DB_NAME  # Opción local
JWT_SECRET=<32+ caracteres>   # en producción el servidor no arranca sin él
ALLOWED_ORIGINS=http://localhost:5173
ADMIN_EMAIL=/ADMIN_PASSWORD=   # obligatorio en despliegues
SHIPPING_COST=0 / FREE_SHIPPING_THRESHOLD=0                    # opcionales
PENDING_ORDER_HOURS=48 / MAX_PENDING_ORDERS=3                   # opcionales
TRUST_PROXY=1                                                   # opcional
LOW_STOCK_THRESHOLD=3 / STORE_TIMEZONE=America/Panama           # opcionales (dashboard)
FRONTEND_URL / API_PUBLIC_URL                                   # opcionales: URLs públicas para enlaces y vistas previas
```

### Frontend (.env en frontend/)
```
VITE_API_URL=http://localhost:5000/api  # Opcional en dev (proxy de Vite); obligatoria en Vercel
VITE_PAYMENT_METHODS=whatsapp           # Métodos del checkout, separados por coma (por defecto solo whatsapp)
VITE_WHATSAPP_NUMBER / VITE_YAPPY_NUMBER / VITE_BANK_*  # Datos de cobro mostrados al cliente
VITE_INSTAGRAM_URL / VITE_FACEBOOK_URL / VITE_TIKTOK_URL  # Redes del pie (vacío = oculto)
VITE_SITE_URL                           # URL pública para vistas previas; en Vercel se detecta sola
VITE_META_PIXEL_ID                      # opcional: píxel de Meta
```

## Demo sin backend
`cd frontend && npm run build:demo` (modo Vite `demo`, variables en `frontend/.env.demo`) genera `dist-demo/`: la tienda completa con un servidor simulado en el navegador (`src/demo/mockBackend.js`, datos en localStorage, `HashRouter`, base relativa). Sirve para probar flujos sin desplegar. Si cambias reglas del backend (precios, estados, stock), replícalas en `mockBackend.js`. El catálogo simulado usa las fotos reales de `public/Post`.

## Modo catálogo (sitio publicado sin backend)
En el build de producción, `main.jsx` consulta `GET /health` (4 s máx.) antes de montar la app. Si el backend no responde, carga `mockBackend.js` con `{ catalog: true }` (import dinámico, chunk aparte) y activa `utils/catalogMode.js`: la tienda muestra el catálogo integrado (sin cuentas, panel ni boletín: responden 503) y el pedido como invitado termina en un mensaje de WhatsApp con todo el detalle (`OrderSuccess.jsx`). Datos en localStorage (`visualmind-catalog-v3`). Con el backend arriba todo funciona como siempre.
- **Vuelta a la tienda real (RF-51)**: en modo catálogo `watchBackend` (`utils/catalogMode.js`) reintenta `/health` cada 10 s, 15 s… hasta 60 s (en pausa con la pestaña oculta). El estado es `off | catalog | online` (`useCatalogStatus`). `CatalogModeNotice` muestra la etiqueta "Catálogo" (RF-52) y, al volver el backend, recarga en la siguiente navegación, salvo en `/checkout` y `/order-success`. El login también avisa.
- **Carrito entre modos**: cada artículo lleva `origin` (`catalog` | `live`, `cartOrigin()`). Al montar, `CartContext` reconcilia por nombre los artículos del otro modo con `GET /products` (`utils/cartSync.js`, `reconcileCart`): conserva talla y cantidad, quita lo que ya no existe y avisa en el carrito. Por eso el seed usa los mismos nombres que `catalogData.js`.
- Las imágenes del frontend (`/Post/...`, logo, placeholders) se sirven desde el propio sitio con `assetUrl`/`getProductImage`; solo `/uploads/...` va al backend.

## Notas de testing
- Los tests importan lógica pura duplicada (no los componentes reales) para hacer property-based testing sin montar React
- fast-check arbitraries están definidos por archivo de test
- Sin tests de integración con DB — todos son unitarios, salvo `frontend/src/pages/Home.health.test.js`, que necesita backend (:5000) y Vite (:5173) encendidos
