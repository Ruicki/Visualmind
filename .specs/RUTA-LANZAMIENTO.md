# Visualmind — Ruta de lanzamiento (antes del 1 de enero de 2027)

> Creada el 11 de diciembre de 2026. Trabajo máximo: **2 semanas (14 – 27 dic)**.
> Lanzamiento: **martes 29 de diciembre**. Margen para imprevistos: 30 y 31 de diciembre.
> Complementa a `PLAN-DE-MEJORA.md` (§7): adelanta lo imprescindible para publicar y deja el resto para enero.

## Calendario

```
Dic 2026   L  M  M  J  V  S  D
          14 15 16 17 18 19 20   Semana 1: contenido real + diseño (CSS)
          21 22 23 24 25 26 27   Semana 2: servidor fijo, seguridad, pruebas (24-25: Navidad, sin trabajo)
          28 29 30 31            28: congelar · 29: LANZAMIENTO · 30-31: margen
```

## 0. Antes de empezar (11 – 13 dic)

| Tarea | Dueño | Estado |
|---|---|---|
| Publicar los arreglos: unir el PR #4 a `main` (botón **Merge** en GitHub) | Dueño | ⬜ |
| Cancelar el pedido de prueba #1EAC77A6 en Admin → Pedidos | Dueño | ⬜ |
| Quitar de `ALLOWED_ORIGINS` la dirección de la vista previa cuando ya no se use | Claude | ⬜ |

## 1. Lo que la página DEBE tener para publicar (criterio de salida)

No se lanza si falta algo de esta lista.

### Servidor y datos
- [ ] **Backend con dirección fija.** Hoy el túnel `trycloudflare.com` cambia de dirección cada vez que se reinicia y depende de que la PC esté prendida. Opción recomendada, gratis: **Render** (`render.yaml` ya existe) + un monitor gratis (UptimeRobot o cron-job.org) cada 10 min para que no se duerma. Ver `PLAN-DE-MEJORA.md` §2.
- [ ] `VITE_API_URL` en Vercel apunta a esa dirección fija; Redeploy.
- [ ] Respaldo de la base antes del lanzamiento (`npm run db:backup`) guardado fuera de la PC.
- [ ] **Catálogo real**: precios, fotos, tallas y stock reales (hoy son los 24 productos de ejemplo con 5 unidades por talla). Borrar o despublicar lo que no se vende.

### Contenido y concepto
- [ ] **Campaña de temporada correcta**: hoy está activa "Halloween 2026" (hasta el 10 de enero). Para un lanzamiento el 29 de diciembre hace falta una campaña de **Navidad / Año Nuevo** (Admin → Eventos), con su banner y productos.
- [ ] Páginas legales revisadas con datos reales de Panamá: Envíos, Devoluciones, Preguntas frecuentes, Privacidad y Términos (`/info/*`).
- [ ] Textos de "Nosotros" y Lookbook con la historia real de la marca.
- [ ] WhatsApp de ventas, Instagram y Facebook correctos (WhatsApp ya está: +507 6314-8640).

### Seguridad
- [ ] Admin con **correo propio** y contraseña nueva. Hoy usa `visualmind@admin.com`, que aparece en la documentación pública del repositorio.
- [ ] `JWT_SECRET` propio en el servidor fijo (Render lo genera solo).
- [ ] `ALLOWED_ORIGINS` solo con la tienda real.

### Calidad
- [ ] Diseño: estilos de las páginas de la tienda pasados a clases (ver §2, Semana 1).
- [ ] Prueba completa en un celular real (Android y iPhone si se puede): ver producto → elegir talla → bolsa → pago → WhatsApp → pedido en el admin → cambiar estado → cancelar.
- [ ] Enlaces directos y compartidos abren bien (`/shop`, `/product/...`) — arreglado en el PR #4.
- [ ] Sin errores en la consola del navegador en las páginas principales.
- [ ] Pruebas automáticas, lint y compilación en verde.

## 2. Plan día por día

### Semana 1 — Contenido real y diseño (14 – 18 dic)

| Día | Claude (código) | Dueño (contenido y cuentas) |
|---|---|---|
| Lun 14 | Pasar a clases CSS: tarjeta de producto y ficha de producto | Lista final de productos que se venden: nombre, precio, tallas, stock |
| Mar 15 | Pasar a clases CSS: tienda y filtros, bolsa, pago | Fotos definitivas (si alguna cambia) |
| Mié 16 | Pasar a clases CSS: pedido recibido, mi cuenta, novedades, colecciones, nosotros, lookbook, info | Cargar o corregir productos en el admin |
| Jue 17 | Revisión visual completa (computadora, celular, modo claro y oscuro) y corrección de lo que aparezca | Textos legales y "Nosotros" (borrador) |
| Vie 18 | Dividir el código en partes más chicas para que la tienda cargue más rápido (hoy el archivo principal pesa más de 500 KB) | Diseñar el banner de la campaña de Navidad / Año Nuevo |

**Entrega de la semana 1:** vista previa con el catálogo real y el diseño ordenado, para revisar el fin de semana.

### Semana 2 — Servidor fijo, seguridad y pruebas (21 – 23 y 26 – 27 dic)

| Día | Claude (código) | Dueño (contenido y cuentas) |
|---|---|---|
| Lun 21 | Acompañar el paso a Render; configurar el monitor para que no se duerma | Crear la cuenta de Render (con GitHub) y pegar las variables del `.env` |
| Mar 22 | Apuntar Vercel a la dirección fija; cerrar `ALLOWED_ORIGINS`; respaldo de la base | Admin con correo propio y contraseña nueva |
| Mié 23 | Crear la campaña de Navidad / Año Nuevo y revisarla en todas las plantillas de banner | Revisar textos legales finales |
| 24 – 25 | — Navidad, sin trabajo — | — |
| Sáb 26 | Corregir lo que salga de las pruebas del dueño | Prueba completa en celular real (lista del §1) y anotar fallos |
| Dom 27 | Últimos arreglos; pruebas, lint y compilación en verde | Aprobar la versión final |

### Lanzamiento (28 – 31 dic)

| Día | Qué |
|---|---|
| Lun 28 | **Congelar**: no más cambios de diseño. Respaldo de la base. Publicar en `main`. |
| Mar 29 | **LANZAMIENTO**: anunciar en Instagram/WhatsApp. Mirar pedidos y errores durante el día. |
| 30 – 31 | Margen: solo arreglos urgentes. |

## 3. Lo que queda para después del lanzamiento (enero 2027)

Mantener fuera de estas 2 semanas para no arriesgar la fecha:
- Dominio propio (`visualmind.com.pa` o `.shop`) y hosting con uso comercial (Vercel Hobby no lo permite; Cloudflare Pages es gratis).
- Píxel y catálogo de Meta, publicidad paga (antes: decisión de marca sobre el fan-art, `PLAN-DE-MEJORA.md` §4).
- Pagos con Yappy o tarjeta con confirmación automática.
- Cupones, margen por producto, reportes.
- Estilos del panel de admin (ya tiene su propio archivo y se ve coherente).

## 4. Riesgos

| Riesgo | Efecto | Qué hacer |
|---|---|---|
| El backend sigue en la PC con túnel temporal | La tienda cae a modo catálogo si la PC se apaga, y cambia la dirección si se reinicia | Render antes del 22 de diciembre (§1) |
| El catálogo real no está listo a tiempo | Se lanza con productos de ejemplo | Lanzar solo con los productos listos; el resto despublicado |
| Fan-art con marcas registradas | Reclamos o bloqueo de cuentas al anunciar | Lanzamiento orgánico; nada de publicidad paga hasta decidir (§3) |
| Cambios de último momento | Errores el día del lanzamiento | Congelar el 28 de diciembre |

## 5. Estado del diseño (CSS)

| Página | Estilos sueltos | Estado |
|---|---|---|
| Portada | 60 → 3 | ✅ Pasada a `pages/Home.css` (11 dic) |
| Valores compartidos | — | ✅ Espaciado, bordes y tamaños de letra en `index.css`; bloques comunes (`.section`, `.section-head`, `.eyebrow`, `.products-grid`, `.pill`) |
| Ficha de producto, tarjeta, tienda, bolsa, pago | 49 / — / 28 / 40 / 37 | ⬜ Semana 1 |
| Pedido recibido, mi cuenta, novedades, colecciones | 61 / 58 / 59 / 36 | ⬜ Semana 1 |
| Nosotros, lookbook, info, login | — | ⬜ Semana 1 |
