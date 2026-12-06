import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Formateador de pies de foto',
  short: 'Ordena hashtags y saltos de línea, y comprueba el límite de cada red',
  description: 'Da formato a un texto para redes sociales: quita hashtags repetidos, muévelos al final, conserva las líneas en blanco y mira cuánto ocupa la publicación en X, Bluesky, Threads, Mastodon, Instagram y LinkedIn.',
  keywords: 'formatear pie de foto contador de caracteres redes sociales longitud publicación hashtags saltos de línea instagram x twitter bluesky threads linkedin',
  underTheHood:
    'Cada red cuenta a su manera: X cuenta el chino, el japonés, el coreano y los emojis como 2 y cada enlace como 23, Mastodon cuenta los enlaces como 23 y el resto cuenta los caracteres tal como se ven. Los límites son para cuentas estándar, comprobados en diciembre de 2026.',
  input: 'Texto',
  placeholder: 'Pega o escribe tu publicación.',
  format: 'Formato',
  dedupeTags: 'Quitar hashtags repetidos',
  tagsToEnd: 'Mover los hashtags al final',
  keepBlankLines: 'Conservar las líneas en blanco en apps que las quitan (añade un carácter invisible)',
  limits: 'Longitud en cada red',
  platform: 'Red',
  length: 'Longitud',
  platforms: {
    x: 'X (cuenta gratuita)',
    bluesky: 'Bluesky',
    threads: 'Threads',
    mastodon: 'Mastodon (límite por defecto)',
    instagram: 'Pie de foto de Instagram',
    linkedin: 'Publicación de LinkedIn',
  },
  fits: 'Cabe',
  over: '{count, plural, one {# de más} other {# de más}}',
  tagsOver: 'Más de {max} hashtags',
  fold: 'Primeros {count} caracteres, visibles antes de «más»:',
  limitsNote: 'Los límites cambian. Las cuentas de pago de X y algunos servidores de Mastodon permiten publicaciones más largas.',
  empty: 'Aquí aparecen tu texto formateado y su longitud en cada red.',
} as const satisfies Messages;
