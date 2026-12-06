import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Comprimir imágenes',
  short: 'Reduce el tamaño de archivos JPEG, PNG, WebP y AVIF',
  description: 'Reduce fotos y gráficos con codificadores modernos y compara el antes y el después. Muchos archivos a la vez, sin subir nada.',
  keywords: 'comprimir imagen foto reducir tamaño optimizar jpeg jpg png webp avif kb mb',
  underTheHood:
    'Tu navegador decodifica las imágenes y un proceso en segundo plano las vuelve a codificar con MozJPEG, libwebp, libavif u OxiPNG compilados a WebAssembly. Al recodificar también se eliminan metadatos ocultos como la ubicación GPS.',
  add: 'Añadir imágenes',
  run: 'Comprimir',
  drop: 'Suelta las imágenes aquí',
  format: 'Formato de salida',
  same: 'Igual que el original',
  formatHint: 'WebP y AVIF suelen ocupar mucho menos que JPEG y funcionan en todos los navegadores actuales.',
  quality: 'Calidad',
  qualityHint: 'Con 75 la mayoría de fotos se ven igual que el original. PNG siempre es sin pérdida.',
  kept: 'ya era óptima, se conserva tal cual',
  errors: {
    decode: 'No se pudo leer esta imagen. Puede estar dañada o usar una codificación poco común.',
    tooLarge: 'Esta imagen tiene demasiados píxeles para procesarla en el navegador (más de 100 megapíxeles).',
    encode: 'No se pudo escribir este formato. Prueba con otro formato de salida.',
  },
} as const satisfies Messages;
