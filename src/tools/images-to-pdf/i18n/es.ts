import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Imágenes a PDF',
  short: 'Convierte fotos, escaneos y capturas en un PDF, una imagen por página',
  description: 'Junta imágenes JPEG, PNG, WebP, AVIF, GIF o BMP en un solo PDF, en el orden que elijas. Elige A4, Carta o el tamaño de la propia imagen, la orientación y los márgenes. Las fotos conservan toda su calidad.',
  keywords: 'imágenes a pdf jpg a pdf png a pdf foto a pdf convertir imágenes a pdf unir imágenes en pdf escaneo a pdf captura a pdf',
  underTheHood:
    'pdf-lib (MIT) crea el PDF en un worker en segundo plano. Los JPEG entran byte a byte, sin pérdida de calidad, y las fotos del móvil se enderezan según su orientación EXIF. Los PNG se incrustan sin pérdida. WebP, AVIF, GIF (primer fotograma) y BMP los decodifica tu navegador y se guardan como PNG si tienen transparencia, o como JPEG con calidad 92. Los metadatos de los JPEG se conservan dentro de ellos.',
  add: 'Añadir imágenes',
  drop: 'Suelta las imágenes aquí',
  run: 'Crear PDF',
  orderHint: 'Una imagen por página, de arriba abajo. Usa las flechas para cambiar el orden.',
  pageSize: 'Tamaño de página',
  sizes: { a4: 'A4', letter: 'Carta (EE. UU.)', image: 'Igual que la imagen', legal: 'Legal (EE. UU.)', a5: 'A5', a3: 'A3' },
  orientation: 'Orientación',
  orientations: { auto: 'Según cada imagen', portrait: 'Vertical', landscape: 'Horizontal' },
  margin: 'Margen',
  margins: { none: 'Ninguno', small: 'Pequeño (6 mm)', large: 'Grande (13 mm)' },
  imageSizeHint: 'Cada página tiene el tamaño de la imagen a 96 píxeles por pulgada.',
  errors: {
    decode: 'No se pudo leer la imagen {n}. Puede estar dañada; quítala e inténtalo de nuevo.',
    tooLarge: 'La imagen {n} es demasiado grande para procesarla en un navegador (más de 100 megapíxeles).',
  },
} as const satisfies Messages;
