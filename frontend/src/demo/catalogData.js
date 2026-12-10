/**
 * @file catalogData.js
 * @description Catálogo inicial de la tienda (datos puros, sin dependencias).
 * Lo usan el servidor simulado (`mockBackend.js`, demo y modo catálogo) y el script del
 * backend que carga el catálogo en una BD vacía (`backend/scripts/seed_catalog.js`), para
 * que la tienda sin servidor y la tienda real muestren lo mismo.
 * Las fotos son las de `public/Post` y se sirven desde el propio sitio.
 */

const JJK = '/Post/Jujutsu kaisen/', OP = '/Post/One pice/', FP = '/Post/Fiestas Patrias 2024/';

export const CATALOG_DESCRIPTION = 'Algodón 100% peinado, estampado DTF de alta duración. Diseño original Visualmind.';

/** [nombre, slug] */
export const CATALOG_CATEGORIES = [
    ['Anime', 'anime'],
    ['Cartoons', 'cartoons'],
    ['Deportes', 'deportes'],
    ['Panamá', 'panama'],
];

export const CATALOG_COLLECTIONS = [
    { name: 'Jujutsu Kaisen', slug: 'jujutsu-kaisen', description: 'Gojo y Sukuna en cuatro colores', image_url: JJK + 'Black-satoru-gojo.webp' },
    { name: 'One Piece', slug: 'one-piece', description: 'Luffy y Zoro', image_url: OP + 'Black-onepiece-luffy.webp' },
    { name: 'Fiestas Patrias', slug: 'fiestas-patrias', description: 'Pollera, guna, emberá', image_url: FP + 'pollera.webp' },
];

/** Campaña de ejemplo: empieza 3 días antes de cargarla y dura 30 días. */
export const CATALOG_CAMPAIGN = {
    name: 'Halloween 2026', slug: 'halloween-2026', description: 'Colección de terror: Uzumaki, alien y más',
    banner_url: '/Post/halloween/uzumaki.webp', accent_color: '#ff6a00', template_type: 'grid',
    type: 'season', button_text: 'Ver colección', button_link: '/shop', countdown_enabled: true,
    start_offset_days: -3, end_offset_days: 30,
};

/** Tallas y stock de ejemplo por talla (la demo los usa; el script del backend usa --stock). */
export const CATALOG_SIZES = [['S', 4], ['M', 8], ['L', 6], ['XL', 3]];

/**
 * Productos. `collection` es el slug de su colección y `campaign: true` los asocia a la
 * campaña de ejemplo. El orden importa: los pedidos de ejemplo de la demo usan índices.
 */
const P = (title, category, price, image_url, hover_image_url, extra = {}) =>
    ({ title, category, price, image_url, hover_image_url, ...extra });

export const CATALOG_PRODUCTS = [
    P('Camiseta Satoru Gojo Negra', 'Anime', 24.99, JJK + 'Black-satoru-gojo.webp', JJK + 'Blanco-satoru-gojo.webp', { featured: true, is_new: true, new_arrival: true, show_on_home: true, collection: 'jujutsu-kaisen' }),
    P('Camiseta Sukuna Beige', 'Anime', 24.99, JJK + 'Beige-sukuna.webp', JJK + 'Black-sukuna.webp', { featured: true, new_arrival: true, collection: 'jujutsu-kaisen' }),
    P('Camiseta Luffy Negra', 'Anime', 22.99, OP + 'Black-onepiece-luffy.webp', OP + 'Blanco-onepiece-luffy.webp', { featured: true, collection: 'one-piece' }),
    P('Camiseta Zoro Gris', 'Anime', 22.99, OP + 'Gris-onepiece-zoro.webp', OP + 'Black-onepiece-zoro.webp', { collection: 'one-piece' }),
    P('Camiseta Snoopy Pink', 'Cartoons', 19.99, '/Post/snoopy/pink-snoopy.webp', '/Post/snoopy/Blanco-snoopy.webp', { new_arrival: true, is_new: true }),
    P('Camiseta Garfield Beige', 'Cartoons', 19.99, '/Post/GARFIELD/Beige-garfield.webp', '/Post/GARFIELD/Black-garfield.webp'),
    P('Camiseta Tom & Jerry Gris', 'Cartoons', 19.99, '/Post/Tomy jerry/Gris-tom&jerry.webp', '/Post/Tomy jerry/Blanco-tom&jerry.webp'),
    P('Camiseta Messi Negra', 'Deportes', 26.99, '/Post/futbol/Black-messi.webp', '/Post/futbol/Blanco-messi.webp', { featured: true, new_arrival: true }),
    P('Camiseta Hollow Knight Negra', 'Anime', 23.99, '/Post/HOllownaig/Blackhollow.webp', '/Post/HOllownaig/Blancohollow.webp', { new_arrival: true }),
    P('Camiseta Pollera', 'Panamá', 21.99, FP + 'pollera.webp', FP + 'guna.webp', { featured: true, collection: 'fiestas-patrias' }),
    P('Camiseta Guna', 'Panamá', 21.99, FP + 'guna.webp', FP + 'embera.webp', { collection: 'fiestas-patrias' }),
    P('Camiseta Uzumaki', 'Anime', 25.99, '/Post/halloween/uzumaki.webp', '/Post/halloween/alien.webp', { campaign: true, new_arrival: true }),
    P('Camiseta Ban Negra', 'Anime', 23.99, '/Post/7 PECADOS/ban-negro.webp', '/Post/7 PECADOS/ban-beige.webp', { new_arrival: true }),
    P('Camiseta Escanor Beige', 'Anime', 23.99, '/Post/7 PECADOS/escanor-beige.webp', '/Post/7 PECADOS/escanor-negro.webp'),
    P('Camiseta Meliodas Negra', 'Anime', 23.99, '/Post/7 PECADOS/meliodas-negro.webp', '/Post/7 PECADOS/meliodas-blanco.webp'),
    P('Camiseta Momo Dandadan', 'Anime', 24.99, '/Post/Dandadan/dandan-momo.webp', '/Post/Dandadan/dandan-turbo-abuela.webp', { new_arrival: true, is_new: true }),
    P('Camiseta Turbo Abuela', 'Anime', 24.99, '/Post/Dandadan/dandan-turbo-abuela.webp', '/Post/Dandadan/dandan-momo.webp'),
    P('Camiseta Silksong', 'Anime', 23.99, '/Post/HOllownaig/silksong2.webp', '/Post/HOllownaig/silkson3.webp'),
    P('Camiseta Satoru Gojo Gris', 'Anime', 24.99, JJK + 'Gris-satoru-gojo.webp', JJK + 'Beige-satoru-gojo.webp', { collection: 'jujutsu-kaisen' }),
    P('Camiseta Luffy Beige', 'Anime', 22.99, OP + 'Beige-onepiece-luffy.webp', OP + 'Gris-onepiece-luffy.webp', { collection: 'one-piece' }),
    P('Camiseta Snoopy Negra', 'Cartoons', 19.99, '/Post/snoopy/Black-snoopy.webp', '/Post/snoopy/Gris-snoopy.webp'),
    P('Camiseta Fatal Fatal', 'Anime', 25.99, '/Post/halloween/fatalfatal.webp', '/Post/halloween/alien.webp', { campaign: true }),
    P('Camiseta Ngäbe', 'Panamá', 21.99, FP + 'ngobe.webp', FP + 'nasso.webp', { collection: 'fiestas-patrias' }),
    P('Camiseta Smile Every Day', 'Cartoons', 18.99, '/Post/Smile-every day/Smile-Black.webp', '/Post/Smile-every day/Smile-pink.webp', { lifecycle_state: 'Draft', admin_notes: 'Borrador: no debe verse en la tienda' }),
];
