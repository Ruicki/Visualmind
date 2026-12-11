# SRS — Especificación de Requisitos de Software
## Visualmind · Tienda en línea de ropa de cultura pop

| Campo | Valor |
|---|---|
| Versión | 2.3 |
| Fecha | 2026-12-11 |
| Estado | Para validación del dueño del producto |
| Estándar de referencia | IEEE 830 / ISO/IEC/IEEE 29148 |
| Repositorio | `Ruicki/Visualmind` |
| Plan de trabajo | `.specs/PLAN-DE-MEJORA.md` |

**Estado:** ✅ Implementado · 🟡 Parcial · ⬜ Pendiente  **Prioridad:** Alta (imprescindible para vender) · Media · Baja

---

## 1. Introducción

### 1.1 Propósito
Definir qué hace Visualmind, con qué calidad y bajo qué restricciones. Es la referencia única del alcance: qué existe, qué falta y qué no se hará. Todo cambio de alcance se registra aquí **antes** de programarlo (§9).

### 1.2 Alcance
Tienda en línea (Panamá, USD) con:
- **Tienda pública**: catálogo, colecciones, campañas y temporadas, carrito, favoritos y compra con o sin cuenta. **Por ahora la venta se coordina por WhatsApp**; Yappy, transferencia y contra entrega ya existen y se activan por configuración; tarjetas quedan para después.
- **Panel de administración**: catálogo, variantes por talla, campañas, destacados, pedidos con historial, reportes CSV, restablecer contraseñas.
- **Modo catálogo**: si el backend no responde, la tienda publicada muestra un catálogo integrado y los pedidos se confirman por WhatsApp.

Objetivo de negocio: vender camisetas en línea con **infraestructura a $0** mientras el volumen lo permita.

### 1.3 Definiciones
| Término | Significado |
|---|---|
| SPA | El frontend React (Single Page Application) |
| Modo catálogo | Tienda publicada funcionando sin backend con los datos de `frontend/src/demo/mockBackend.js` |
| Cold start | Los ~50 s que tarda Render gratis en despertar el backend tras 15 min sin tráfico |
| Campaña / Temporada | Evento de marketing (`type = campaign` / `season`) con banner, fechas y cuenta regresiva |
| Ciclo de vida | Estado del producto: `Draft`, `Published`, `Legacy`, `Archived`; solo `Published`/`Legacy` se ven en la tienda |
| Pedido pendiente | Pedido en `pending` (sin pagar); Yappy/transferencia vencen a las 48 h |

### 1.4 Referencias
`AGENTS.md` (guía técnica), `DEPLOY.md` (despliegue), `render.yaml` (Blueprint de Render), `backend/schema.sql` (modelo de datos), `MAPA_CAMPAÑAS.md`.

---

## 2. Descripción general

### 2.1 Perspectiva del producto
```
Navegador ──► Vercel: frontend React 19 + Vite 7 (SPA estática)
                 │ HTTPS /api/*  (JWT en Authorization)          si /health falla en 4 s
                 ▼                                              └──► modo catálogo (sin backend)
              Render: backend Express 5 (Node 22) — también /uploads/* y /share/p/:id
                 │ SSL
                 ▼
              Neon: PostgreSQL (datos + imágenes subidas en uploaded_files)
```

### 2.2 Usuarios y roles
| Rol | Acceso |
|---|---|
| Visitante | Catálogo, carrito, favoritos locales, **compra como invitado**, boletín |
| Cliente (`customer`) | Lo anterior + perfil, direcciones, historial de pedidos |
| Administrador (`admin`) | Panel `/admin` completo |

### 2.3 Restricciones
| ID | Restricción |
|---|---|
| R-01 | Costo de infraestructura **$0**: Neon Free, Render Free, Vercel Hobby. Railway descartado por ser de pago. |
| R-02 | Render Free: duerme a los 15 min (cold start ~50 s), disco efímero, 750 h/mes. |
| R-03 | Neon Free: ~0.5 GB por proyecto y horas de cómputo limitadas; región AWS us-east-1. |
| R-04 | Vercel Hobby: solo uso **no comercial**. |
| R-05 | Stack: React 19 + Vite 7, Express 5 + `pg`, PostgreSQL, JavaScript sin TypeScript. |
| R-06 | Credenciales solo en variables de entorno de cada plataforma; el repositorio es **público**. |
| R-07 | Pago manual: no hay pasarela automática; el admin confirma cada pago. Etapa actual: solo "Coordinar por WhatsApp". |
| R-08 | Etapa actual: el backend puede correr en una **PC del negocio** expuesta con un túnel (Cloudflare), usando Neon como BD. Pasar a la nube solo cambia `VITE_API_URL` (ver `SERVIDOR-PC.md`). |

### 2.4 Supuestos y dependencias
- Mercado Panamá, moneda USD, sin ITBMS en los productos (total = subtotal + envío).
- Comunicación con clientes por WhatsApp (comprobantes de pago, recuperar contraseña).
- Dependencias: GitHub (despliegue automático desde `main`), Neon, Render, Vercel, Meta (píxel y catálogo, opcionales).
- Volumen inicial bajo (decenas de pedidos al mes).

---

## 3. Requisitos funcionales

### 3.1 Catálogo
| ID | Requisito | Prio. | Estado | Criterios de aceptación |
|---|---|---|---|---|
| RF-01 | Listar productos visibles en `/shop` con filtros por categoría/subcategoría | Alta | ✅ | Solo `Published`/`Legacy`; nunca se envían `admin_notes` |
| RF-02 | Detalle de producto con fotos (principal y hover), precio, tallas con stock y guía de tallas | Alta | ✅ | Talla agotada no se puede elegir |
| RF-03 | Colecciones, novedades, lookbook, sobre nosotros, 404 | Media | ✅ | Rutas desconocidas → NotFound |
| RF-04 | Compartir producto con vista previa (foto, nombre, precio) en WhatsApp/Facebook | Media | ✅ | `GET /share/p/:id` devuelve Open Graph y redirige a la ficha |
| RF-05 | Mostrar un producto en la tienda **sin** enviarlo al feed de Meta (p. ej. diseños de terceros) | Media | ✅ | Interruptor "No anunciar en Meta/Google" en el producto (`exclude_from_feed`); `catalog.csv` no lo incluye y la tienda sí lo muestra; la tienda pública nunca recibe el campo |

### 3.2 Marketing
| ID | Requisito | Prio. | Estado | Criterios de aceptación |
|---|---|---|---|---|
| RF-10 | CRUD de campañas/temporadas (banner, 3 imágenes secundarias, color, fechas, botón, cuenta regresiva) | Alta | ✅ | Cambios visibles sin redeploy |
| RF-11 | Expiración automática de campañas vencidas | Media | ✅ | Pasan a inactivas al arrancar y bajo demanda |
| RF-12 | Slots de productos destacados en la home | Media | ✅ | Respeta el orden del admin |
| RF-13 | Boletín con exportación CSV de suscriptores | Baja | ✅ | Email repetido no se duplica |
| RF-14 | Feed de catálogo para Meta Commerce / Google Merchant | Media | ✅ | `GET /api/feeds/catalog.csv` |
| RF-15 | Píxel de Meta (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase) | Media | ✅ | Solo con `VITE_META_PIXEL_ID` |
| RF-16 | Cupones de descuento con límite de usos | Baja | ⬜ | Código inválido/vencido → mensaje claro |

### 3.3 Compra
| ID | Requisito | Prio. | Estado | Criterios de aceptación |
|---|---|---|---|---|
| RF-20 | Carrito lateral persistente | Alta | ✅ | Sobrevive a recargar |
| RF-21 | Compra **con o sin cuenta** (invitado con email y teléfono) | Alta | ✅ | Pedido de invitado sale con etiqueta *Invitado* en el admin |
| RF-22 | El servidor calcula precios, envío y total; el frontend muestra la misma fórmula | Alta | ✅ | Un total manipulado en el navegador se ignora |
| RF-23 | Validar y descontar stock por talla al pedir; devolverlo al cancelar o vencer | Alta | ✅ | Sin stock → error claro |
| RF-24 | Venta coordinada por WhatsApp: el pedido se registra (reserva stock, aparece en el admin) y el cliente envía el detalle por WhatsApp para acordar pago y entrega | Alta | ✅ | Método `whatsapp` preseleccionado cuando es el único; mensaje con artículos, tallas, total y datos de envío; vence a las 48 h sin confirmar |
| RF-24b | Métodos de pago del checkout configurables sin tocar código (`VITE_PAYMENT_METHODS`: `whatsapp`, `yappy`, `transfer`, `cash_on_delivery`) | Media | ✅ | Por defecto solo `whatsapp`; el admin sigue mostrando pedidos de cualquier método |
| RF-24c | Pago con tarjeta y Yappy integrados (pasarela con confirmación automática) | Media | ⬜ | Fase posterior: el pedido pasa a *Pagado* solo con el pago confirmado por la pasarela |
| RF-25 | Vencimiento de pedidos sin pagar (48 h) y máximo 3 pendientes por cliente | Media | ✅ | Configurable con `PENDING_ORDER_HOURS` / `MAX_PENDING_ORDERS` |
| RF-26 | Envío configurable (costo y umbral de envío gratis) sin tocar código | Media | ✅ | `SHIPPING_COST`, `FREE_SHIPPING_THRESHOLD` |

### 3.4 Cuenta
| ID | Requisito | Prio. | Estado | Criterios de aceptación |
|---|---|---|---|---|
| RF-30 | Registro e inicio de sesión (JWT) | Alta | ✅ | Contraseña 8+ con letras y números; registro siempre crea `customer` |
| RF-31 | Perfil, direcciones e historial de pedidos | Media | ✅ | Cada usuario ve solo lo suyo |
| RF-32 | Recuperar contraseña sin correo: enlace de un solo uso (24 h) generado por el admin y enviado por WhatsApp | Media | ✅ | Usarlo cierra las sesiones abiertas |

### 3.5 Administración
| ID | Requisito | Prio. | Estado | Criterios de aceptación |
|---|---|---|---|---|
| RF-40 | `/admin` solo para rol `admin` (rol leído de la BD en cada petición) | Alta | ✅ | Cliente → 403 |
| RF-41 | CRUD de productos con variantes por talla, fotos, ciclo de vida, prioridad, notas internas | Alta | ✅ | Fotos persisten en Neon; edición concurrente → 409 `STALE_PRODUCT` |
| RF-42 | Categorías y colecciones | Alta | ✅ | Aparecen en los filtros con su nombre ("Panamá"); el producto guarda el **slug** de la categoría; renombrar el slug mueve sus productos; el conteo por categoría es real |
| RF-43 | Pedidos: estados `pending → paid → shipped → delivered`, cancelar desde pending/paid, historial en `order_events`, aviso de pedidos nuevos | Alta | ✅ | Cancelar devuelve stock y no se puede reabrir |
| RF-44 | Dashboard: ventas cobradas, pendiente de cobro, pedidos, clientes, gráfico, lo más vendido, últimos pedidos y stock bajo | Media | ✅ | Ventas = paid/shipped/delivered; gráfico de 7 o 30 días con los días sin venta en 0 y en hora de Panamá; clientes = cuentas + invitados distintos; últimos pedidos con el nombre del invitado; stock bajo por talla con `LOW_STOCK_THRESHOLD` (3) unidades o menos, solo productos visibles |
| RF-45 | Reporte de ventas CSV por rango de fechas | Media | ✅ | Subtotal, envío y total por pedido |
| RF-46 | Admin inicial desde `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Alta | ✅ | Sin contraseñas en el código |
| RF-47 | **Cargar el catálogo inicial** en una BD vacía con un comando (`npm run db:seed`) | Alta | ✅ | Crea categorías, colecciones, la temporada de ejemplo, productos con tallas y destacados desde `catalogData.js` (el mismo del modo catálogo); stock 0 o `--stock N`; correrlo dos veces no duplica |
| RF-48 | Costo unitario y margen por producto en el dashboard | Baja | ⬜ | Margen bruto mensual = ventas − costo de lo vendido |
| RF-49 | **Panel usable en el celular** | Alta | ✅ | Menú lateral como cajón con botón ☰ por debajo de 960 px; tarjetas y rejillas se apilan; Productos y Pedidos se ven como tarjetas por debajo de 720 px; otras tablas con scroll propio; modales a pantalla completa por debajo de 600 px; botones de editar/borrar visibles en pantallas táctiles |
| RF-49b | Navegación coherente del panel | Media | ✅ | Cinco secciones (Dashboard, Catálogo, Eventos, Pedidos, Ajustes) y la cabecera muestra la sección abierta; las rutas viejas (`/admin/campaigns`, `/admin/categories`, `/admin/collections`, `/admin/featured-products`) redirigen a su sección; la pestaña del catálogo vive en la URL (`?seccion=`) |

### 3.6 Modo catálogo y experiencia
| ID | Requisito | Prio. | Estado | Criterios de aceptación |
|---|---|---|---|---|
| RF-50 | Si el backend no responde, la tienda abre en modo catálogo y el pedido termina en WhatsApp | Alta | ✅ | Cuentas, panel y boletín responden 503 |
| RF-51 | Al despertar el backend, salir del modo catálogo sin perder el carrito | Alta | ✅ | Reintento de `/health` en segundo plano (10 s, 15 s… hasta 60 s; en pausa con la pestaña oculta); aviso "La tienda real ya está lista" y cambio solo en la siguiente navegación (nunca en checkout); el carrito se pasa a los productos reales por nombre, con talla y cantidad, y avisa si algo ya no existe |
| RF-52 | Aviso visible cuando la tienda está en modo catálogo | Media | ✅ | Etiqueta discreta "Catálogo" en toda la tienda (no en el panel) y aviso en el login de que las cuentas no están disponibles |
| RF-53 | Tema claro (por defecto) / oscuro; español / inglés | Baja | ✅ | Preferencia recordada |

---

## 4. Requisitos no funcionales

| ID | Categoría | Requisito | Estado |
|---|---|---|---|
| RNF-01 | Costo | Operación mensual a $0 dentro de los límites gratuitos | ✅ |
| RNF-02 | Rendimiento | Con backend despierto, catálogo en < 2 s; fotos WebP ≤ 1600 px | ✅ |
| RNF-03 | Disponibilidad | El cold start no debe dejar la tienda en modo catálogo: frontend tolerante (RF-51) y timeout de axios de 60 s; monitor externo de `/api/health` cada 10 min cuando el backend esté en Render | ✅ código (el monitor se configura al pasar a Render, `PLAN-DE-MEJORA.md` Paso 2) |
| RNF-04 | Durabilidad | Productos, pedidos, usuarios e imágenes viven en Neon, no en el disco del servidor | ✅ |
| RNF-05 | Coherencia | El modo catálogo muestra los mismos productos y precios que la tienda real | 🟡 mismo origen de datos (`catalogData.js`); los cambios hechos en el admin aún no llegan al modo catálogo |
| RNF-14 | Portabilidad | El backend corre igual en una PC (túnel) o en Render; mover el backend no exige migrar datos (BD en Neon) | ✅ |
| RNF-15 | Diseño adaptable | Tienda y panel sin scroll horizontal entre 360 y 1440 px; margen lateral mínimo de 16 px en móvil; textos sobre fotos en colores fijos (legibles en tema claro y oscuro) | ✅ |
| RNF-06 | Seguridad — credenciales | bcrypt; `JWT_SECRET` ≥ 32 caracteres obligatorio; `token_version` invalida sesiones; contraseña de admin nueva en cada despliegue nuevo | ✅ código / ⬜ rotación |
| RNF-07 | Seguridad — red | CORS por `ALLOWED_ORIGINS`, `helmet`, cabeceras en `vercel.json`, HTTPS, SSL a Neon | ✅ |
| RNF-08 | Seguridad — abuso | Rate limit: login 10 fallos/15 min, registro 5/h, boletín 5/h, invitados 5 pedidos/h | ✅ |
| RNF-09 | Seguridad — archivos | Solo JPEG/PNG/WebP verificados por firma | ✅ |
| RNF-10 | Mantenibilidad | Lint sin errores; tests Vitest + fast-check; `AGENTS.md` al día; estilos del panel en un solo archivo (`admin.css`) y cabecera común (`AdminPageHeader`) | ✅ |
| RNF-11 | Observabilidad | `/api/health` con prueba de BD; logs en Render | ✅ |
| RNF-12 | Respaldo | Exportación mensual de la BD a un lugar externo: `npm run db:backup -- --out <carpeta>` (JSON comprimido con todas las tablas, sin instalar `pg_dump`) y `npm run db:restore` para volver; probado con restauración idéntica tabla por tabla | ✅ |
| RNF-13 | Legal | Páginas legales publicadas; publicidad paga solo con diseños propios o licenciados | 🟡 |

---

## 5. Interfaces externas

### 5.1 Usuario
Tienda: `/`, `/shop`, `/collections`, `/new-arrivals`, `/lookbook`, `/about`, `/product/:id`, `/wishlist`, `/checkout`, `/order-success`, `/login`, `/profile`, `/reset-password`, `/info/:page`, 404.
Admin: Dashboard, Productos, Pedidos, Categorías, Colecciones, Campañas, Eventos, Destacados, Ajustes.

### 5.2 API (base `/api`, JWT en `Authorization: Bearer`)
| Recurso | Público | Cliente | Admin |
|---|---|---|---|
| `auth` | login, register, reset-password | me (GET/PUT) | promote, reset-link |
| `products`, `categories`, `collections` | lectura | — | CRUD |
| `campaigns` | `/` (activas), `/active-all`, `/upcoming` | — | `/admin`, CRUD, expire |
| `featured-products` | lectura | — | slots |
| `orders` | `POST /` (invitado), `GET /pricing` | `GET /my` | `/all`, cambio de estado |
| `addresses` | — | CRUD propio | — |
| `admin` | — | — | stats, reports/sales.csv, reports/newsletter.csv |
| `newsletter` | subscribe | — | — |
| `feeds` | catalog.csv | — | — |
| `health` | `GET /health` | — | — |
Fuera de `/api`: `GET /uploads/*` (disco → BD) y `GET /share/p/:id`.

### 5.3 Servicios
| Servicio | Variables |
|---|---|
| Neon | `DATABASE_URL` (cadena *pooled*, SSL) |
| PC + túnel Cloudflare (etapa actual) | `backend/.env` con las mismas variables que Render; `SERVIDOR-PC.bat` |
| Render | `render.yaml`; `JWT_SECRET`, `ALLOWED_ORIGINS`, `FRONTEND_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NODE_ENV`; opcionales de precios y pedidos |
| Vercel | `VITE_API_URL` (obligatoria), `VITE_PAYMENT_METHODS`, `VITE_WHATSAPP_NUMBER`, `VITE_YAPPY_NUMBER`, `VITE_BANK_*`, redes, `VITE_SITE_URL`, `VITE_META_PIXEL_ID` |

---

## 6. Modelo de datos

```
users ─┬─< orders ─< order_events          products ─< product_variants (talla, stock)
       ├─< shipping_addresses                 ├─> collections / campaigns / seasons
       └─< password_resets                    └─< featured_product_slots
categories · newsletter_subscribers · uploaded_files (ruta → bytes) · coupons, stock_logs, order_items (creadas, sin uso)
```
`orders` guarda los artículos (JSONB), subtotal, envío, total, método de pago, datos de envío y si es de invitado. `products.stock` = suma de sus variantes. `products.category` guarda el slug de `categories` (el esquema convierte los nombres viejos al arrancar) y `products.sub_category` la franquicia (Jujutsu Kaisen, One Piece…). Detalle en `backend/schema.sql`.

---

## 7. Historias de usuario clave

| ID | Historia | Req. |
|---|---|---|
| HU-01 | Como visitante quiero ver el catálogo real aunque el servidor esté despertando | RF-50, RF-51, RNF-03 |
| HU-02 | Como cliente quiero comprar sin crear cuenta y pagar con Yappy | RF-21, RF-24 |
| HU-03 | Como admin quiero cargar el catálogo inicial sin crear 24 productos a mano | RF-47 |
| HU-04 | Como admin quiero confirmar pagos, despachar y ver mis ventas del mes | RF-43, RF-44, RF-45 |
| HU-05 | Como dueño quiero anunciar en Meta sin arriesgar la cuenta por derechos de autor | RF-05, RNF-13 |
| HU-06 | Como dueño quiero saber mi margen y cuántas camisetas cubren mis gastos | RF-48 |

---

## 8. Fuera de alcance y riesgos

**Fuera de alcance (v2):** app móvil, pasarela de pago automática, envíos internacionales, marketplace multi-vendedor, correo transaccional.

| ID | Riesgo | Impacto | Mitigación |
|---|---|---|---|
| RS-01 | Backend caído → web en modo catálogo con datos de ejemplo | Alto | Fase 0 del plan (Neon + Render) |
| RS-02 | Cold start de Render deja la tienda en modo catálogo | Alto | Monitor de `/api/health` + RF-51 |
| RS-03 | BD nueva vacía → tienda sin productos | Alto | RF-47 |
| RS-04 | Contraseñas viejas del admin en el historial público | Alto | `ADMIN_PASSWORD` nueva, nunca usada |
| RS-05 | Diseños de marcas registradas (Messi, One Piece, Jujutsu Kaisen, Snoopy…) | Alto | Decisión con el socio; RF-05; anunciar solo diseños propios |
| RS-06 | Vercel Hobby prohíbe uso comercial | Medio | Dominio propio + hosting comercial gratis (Render Static/Cloudflare Pages) |
| RS-07 | Límite de 0.5 GB de Neon (imágenes en BD) | Medio | WebP comprimido; migrar a R2/Cloudinary al crecer |
| RS-08 | Sin respaldo de la BD | Medio | RNF-12 |
| RS-09 | Backend en PC: si se apaga o suspende, la tienda vuelve al modo catálogo (sin admin) | Medio | PC sin suspensión; pasar a la nube al empezar a vender en serio |
| RS-10 | La URL del túnel rápido (`trycloudflare.com`) cambia al reiniciarlo y no tiene garantía | Medio | Actualizar `VITE_API_URL` + Redeploy; con dominio propio, túnel con nombre (URL fija) |

---

## 9. Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 2026-09-23 | Primera versión (rama sin fusionar; superada por v2.0) |
| 2.0 | 2026-12-10 | Actualizado al estado de `main` (PR #1–#3: pago manual, invitado, stock en servidor, reportes, modo catálogo). Nuevos RF-05, RF-47, RF-51, RF-52, RNF-03, RNF-05, RNF-12 a partir del diagnóstico de la web en vivo |
| 2.1 | 2026-12-10 | Pedido del dueño: backend en una PC mientras tanto (R-08, RNF-14, RS-09, RS-10) y venta solo por WhatsApp (RF-24, RF-24b); tarjetas/Yappy integrados pasan a RF-24c. RF-47 implementado |
| 2.2 | 2026-12-10 | Pedido del dueño: mejorar el panel, corregir incongruencias, "rescalar" (adaptar a celular) y refactorizar. Nuevos RF-49, RF-49b y RNF-15; RF-42 y RF-44 precisados. Auditoría en `PLAN-DE-MEJORA.md` §3b |
| 2.3 | 2026-12-11 | Hitos 2 y 3 del plan: RF-05, RF-51, RF-52, RNF-03 (código) y RNF-12 implementados; RF-52 precisado (etiqueta en toda la tienda y aviso en el login); RF-49 con tarjetas en el celular para Productos y Pedidos |
