import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Recortar imagen',
  short: 'Recorta una foto libremente, a una proporción fija o en forma de círculo o con esquinas redondeadas',
  description:
    'Arrastra el recuadro o escribe los píxeles exactos para recortar una imagen. Fíjalo a una proporción como 1:1, 4:5 o 16:9, o recórtalo en círculo o en cuadrado redondeado para avatares e iconos. Funciona con JPEG, PNG, WebP, AVIF, GIF y BMP.',
  keywords:
    'recortar imagen recortar foto online cortar imagen proporción 1:1 16:9 recorte cuadrado recorte circular avatar foto de perfil imagen redonda esquinas redondeadas',
  underTheHood:
    'La imagen se decodifica en un proceso en segundo plano con el decodificador del navegador (así las fotos del móvil se recortan tal como se ven), se corta en un lienzo y se vuelve a codificar con MozJPEG, libwebp, libavif u OxiPNG. Los círculos y las esquinas redondeadas dejan píxeles transparentes fuera de la forma, que JPEG no puede guardar, así que se guardan como PNG salvo que elijas WebP.',
  add: 'Añadir una imagen',
  run: 'Recortar',
  drop: 'Suelta una imagen aquí',
  editor: 'Zona de recorte',
  editorHint:
    'Arrastra el recuadro o sus tiradores, o pulsa fuera de él para empezar uno nuevo. Con el recuadro enfocado, las flechas lo mueven y Mayús + flechas cambian su tamaño.',
  loadFailed: 'Tu navegador no puede mostrar esta imagen para recortarla.',
  x: 'Borde izquierdo (X)',
  y: 'Borde superior (Y)',
  width: 'Ancho',
  height: 'Alto',
  px: 'px',
  reset: 'Restablecer',
  aspect: 'Proporción',
  free: 'Libre',
  original: 'Original',
  shape: 'Forma',
  rect: 'Rectángulo',
  rounded: 'Esquinas redondeadas',
  circle: 'Círculo u óvalo',
  radius: 'Radio de las esquinas (%)',
  shapeHint: 'Lo que queda fuera de la forma se vuelve transparente, así que JPEG no está disponible.',
  format: 'Formato',
  same: 'Igual que el original',
  quality: 'Calidad',
  resultAlt: 'Imagen recortada',
  errors: {
    decode: 'No se pudo leer esta imagen. Puede estar dañada o usar una codificación poco común.',
    tooLarge: 'La imagen es demasiado grande para procesarla en un navegador (más de 100 megapíxeles).',
    encode: 'No se pudo escribir este formato. Prueba con otro.',
  },
} as const satisfies Messages;
