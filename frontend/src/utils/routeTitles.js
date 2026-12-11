/**
 * Título por defecto de la pestaña según la ruta. Las páginas que conocen un
 * título más preciso (producto, tienda…) lo sobrescriben con su propio <SEO>.
 * Antes, las páginas sin <SEO> heredaban el título de la página anterior.
 */
const TITLES = [
  ['/', 'Inicio'],
  ['/shop', 'Tienda'],
  ['/collections', 'Colecciones'],
  ['/new-arrivals', 'Novedades'],
  ['/about', 'Nosotros'],
  ['/lookbook', 'Lookbook'],
  ['/checkout', 'Pago'],
  ['/wishlist', 'Favoritos'],
  ['/login', 'Iniciar sesión'],
  ['/reset-password', 'Restablecer contraseña'],
  ['/profile', 'Mi cuenta'],
  ['/order-success', 'Pedido recibido'],
  ['/info/shipping', 'Envíos'],
  ['/info/returns', 'Devoluciones'],
  ['/info/faq', 'Preguntas frecuentes'],
  ['/info/privacy', 'Política de privacidad'],
  ['/info/terms', 'Términos de servicio'],
];

export function defaultTitleFor(pathname = '/') {
  const path = (String(pathname).split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/';
  const exact = TITLES.find(([p]) => p === path);
  if (exact) return exact[1];
  if (path.startsWith('/product/')) return 'Producto';
  if (path.startsWith('/info/')) return 'Información';
  if (path.startsWith('/admin')) return 'Admin';
  return 'Página no encontrada';
}
