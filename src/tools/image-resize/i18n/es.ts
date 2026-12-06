import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Redimensionar y convertir imágenes',
  short: 'Cambia el tamaño o el formato: JPEG, PNG, WebP, AVIF',
  description: 'Redimensiona fotos por porcentaje, para que quepan en un recuadro o a un tamaño exacto, y convierte entre JPEG, PNG, WebP y AVIF. También abre GIF y BMP.',
  keywords: 'redimensionar imagen escalar reducir ampliar dimensiones píxeles convertir jpg a png png a jpg webp avif gif bmp',
  underTheHood:
    'El remuestreo usa el filtro Lanczos3 en luz lineal (como muchos editores de fotos) y después la imagen se recodifica con MozJPEG, libwebp, libavif u OxiPNG en segundo plano.',
  add: 'Añadir imágenes',
  run: 'Redimensionar',
  drop: 'Suelta las imágenes aquí',
  size: 'Tamaño',
  fit: 'Encajar en',
  percent: 'Porcentaje',
  exact: 'Tamaño exacto',
  scale: 'Escala (%)',
  maxWidth: 'Ancho máximo',
  maxHeight: 'Alto máximo',
  width: 'Ancho',
  height: 'Alto',
  px: 'px',
  fitHint: 'Mantiene las proporciones. Las imágenes más pequeñas conservan su tamaño.',
  keepRatio: 'Mantener proporciones (el alto sigue al ancho)',
  format: 'Formato',
  same: 'Igual que el original',
  quality: 'Calidad',
  errors: {
    decode: 'No se pudo leer esta imagen. Puede estar dañada o usar una codificación poco común.',
    tooLarge: 'La imagen o el tamaño pedido es demasiado grande para procesarlo en el navegador (más de 100 megapíxeles).',
    encode: 'No se pudo escribir este formato. Prueba con otro.',
  },
} as const satisfies Messages;
