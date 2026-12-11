# 🖥️ Servidor en tu PC (gratis, mientras tanto)

La tienda en Vercel se conecta a un backend que corre en **tu PC**, a través de un túnel seguro.
Los datos viven desde el primer día en **Neon** (nube). Por eso, cuando quieras pasar el
backend a la nube, **solo cambias a dónde apunta `VITE_API_URL`**: no hay datos que mover.

```
Clientes ──► Vercel (tienda) ──HTTPS──► túnel Cloudflare ──► tu PC: backend :5000 ──SSL──► Neon (datos + fotos)
                     │
                     └── si tu PC está apagada, la tienda abre sola en modo catálogo (pedidos por WhatsApp)
```

## Lo que necesitas (una sola vez)

1. **Node.js 22 LTS** (nodejs.org) y **Git**.
2. **cloudflared**, para el túnel. En PowerShell: `winget install --id Cloudflare.cloudflared`
3. El proyecto **Neon** creado y su cadena **Pooled connection** (`postgresql://...sslmode=require`).

## 1. Configurar el backend

```powershell
git clone https://github.com/Ruicki/Visualmind.git
cd Visualmind\backend
copy .env.example .env
```

Abre `backend\.env` y deja estas líneas (las de `DB_USER`, `DB_HOST`, etc. se ignoran si hay `DATABASE_URL`):

```env
NODE_ENV=production
DATABASE_URL=postgresql://...-pooler...neon.tech/neondb?sslmode=require
JWT_SECRET=           # genera uno con el comando de abajo
ADMIN_EMAIL=tu-correo@ejemplo.com
ADMIN_PASSWORD=       # contraseña NUEVA, nunca usada: 8+ caracteres con letras y números
ALLOWED_ORIGINS=https://visualmind-one.vercel.app,http://localhost:5173
FRONTEND_URL=https://visualmind-one.vercel.app
```

Para generar `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

> `.env` nunca se sube a GitHub (está en `.gitignore`). No lo compartas por chat.

## 2. Instalar y cargar el catálogo

```powershell
npm ci
npm run db:seed -- --stock 5
```

`db:seed` crea las tablas y el admin, y carga el mismo catálogo que muestra hoy el modo
catálogo: 4 categorías, 3 colecciones, la temporada **Halloween 2026** con cuenta regresiva,
24 camisetas con tallas S–XL y los 5 destacados de la home. `--stock 5` pone 5 unidades por
talla para poder probar compras; sin él, el stock queda en 0 y lo pones en el admin. Puedes
correrlo varias veces: lo que ya existe no se duplica.

## 3. Encender el servidor

Doble clic en **`SERVIDOR-PC.bat`** (en la raíz del proyecto). Abre dos ventanas:

- **Visualmind backend**: debe decir `Servidor corriendo` y `Esquema verificado`.
- **Visualmind tunel**: muestra una URL `https://algo-al-azar.trycloudflare.com`.

Prueba en el navegador `https://algo-al-azar.trycloudflare.com/api/health` → `"status":"ok"`.

*Solo en tu PC, sin túnel:* `DEV.bat` y abre `http://localhost:5173` (usa la misma BD de Neon).

## 4. Conectar la tienda (Vercel)

1. Vercel → proyecto `visualmind` → **Settings → Environment Variables**:
   - `VITE_API_URL` = `https://algo-al-azar.trycloudflare.com/api` (con `/api` al final)
   - `VITE_WHATSAPP_NUMBER` = el WhatsApp de ventas (p. ej. `+50760000000`)
   - `VITE_PAYMENT_METHODS` = `whatsapp` (es el valor por defecto; ver "Ventas por WhatsApp")
2. **Deployments → Redeploy** del último deploy de producción.

## 5. Probar

- [ ] La tienda abre **sin** el modo catálogo y muestra la temporada Halloween y los destacados.
- [ ] `/login` con `ADMIN_EMAIL` / `ADMIN_PASSWORD` → `/admin` funciona.
- [ ] Pedido de prueba como invitado → "Coordinar por WhatsApp" → se abre WhatsApp con el detalle
      → el pedido aparece en **Admin → Pedidos** como *Pendiente de pago*.
- [ ] Marca el pedido de prueba como **Cancelado** (devuelve el stock).

## Ventas por WhatsApp (configuración actual)

El checkout ofrece solo **"Coordinar por WhatsApp"**: el pedido queda registrado (reserva el
stock y aparece en el admin) y el cliente envía el detalle por WhatsApp para acordar pago y
entrega. En el admin lo pasas a *Pagado → Enviado → Entregado*. Si en 48 h nadie lo confirma,
se cancela solo y el stock vuelve (`PENDING_ORDER_HOURS`).

Para ofrecer más métodos más adelante, sin tocar código: `VITE_PAYMENT_METHODS=yappy,transfer,whatsapp`
(y los datos `VITE_YAPPY_NUMBER`, `VITE_BANK_*`), luego Redeploy. Tarjetas requieren una pasarela (pendiente).

## Cosas a saber

| Tema | Detalle |
|---|---|
| **La URL del túnel cambia** | Cada vez que reinicias el túnel, `trycloudflare.com` da otra URL: actualiza `VITE_API_URL` y haz Redeploy. Cloudflare los ofrece para pruebas, sin garantía de disponibilidad. |
| **URL fija (recomendado si dura semanas)** | Con un dominio propio en Cloudflare (lo vas a necesitar para vender, ver plan Fase 3) creas un túnel con nombre: `api.tudominio.com` siempre apunta a tu PC. El día que pases a la nube, cambias ese DNS hacia Render y **ni siquiera tocas Vercel**. Otra opción gratis es Tailscale Funnel (`*.ts.net`); no se verificó aquí si entrega la IP real del visitante al backend, algo que necesitan los límites de intentos. |
| **PC encendida** | Desactiva la suspensión (Configuración → Sistema → Inicio/apagado → Suspender: Nunca). Si la PC se apaga, la tienda no se cae: abre en modo catálogo (con la etiqueta "Catálogo · pedidos por WhatsApp") y los pedidos llegan por WhatsApp, pero sin admin. Cuando la PC vuelve, la tienda lo detecta sola en menos de un minuto y pasa a la tienda real sin perder el carrito. |
| **Seguridad** | No abras puertos en el router: el túnel sale desde la PC. Mantén Windows actualizado. Solo el puerto 5000 queda expuesto, a través del túnel. |
| **Fotos** | Las que subes desde el admin se guardan también en Neon (`uploaded_files`), así que sobreviven al cambio de servidor. |

## Copia de seguridad (una vez al mes)

```
cd backend
npm run db:backup                                  # guarda backend\backups\visualmind-AAAAMMDD-HHMM.json.gz
npm run db:backup -- --out "G:\Mi unidad\Visualmind"   # o directo en tu carpeta de Google Drive
```

Guarda productos, pedidos, clientes, campañas y las fotos subidas. **Tiene datos de clientes**:
guárdalo en un lugar privado (nunca en el repo; `backend/backups/` está ignorado por git).
Neon solo guarda unas horas de historial en el plan gratis, por eso conviene esta copia propia.

Para restaurar en una BD nueva (p. ej. si pierdes el proyecto de Neon): pon su `DATABASE_URL`
en `backend\.env` y corre `npm run db:restore -- <archivo> --force`. Todo va en una transacción:
si algo falla, la BD queda como estaba.

## Pasar a la nube (cuando quieras)

1. Render → New → **Blueprint** con este repo (`render.yaml`), con las **mismas variables** de tu `backend\.env`.
2. Vercel → `VITE_API_URL` = `https://<tu-servicio>.onrender.com/api` → Redeploy.
3. Cierra `SERVIDOR-PC.bat`. Los datos ya están en Neon: no hay nada que copiar.

Detalle completo de Render: `DEPLOY.md` y `.specs/PLAN-DE-MEJORA.md` (Fase 0).
