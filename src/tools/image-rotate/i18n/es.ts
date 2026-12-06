import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Rotar, voltear y enderezar imágenes',
  short: 'Gira fotos 90°, crea su reflejo o nivela un horizonte torcido',
  description:
    'Gira imágenes a la izquierda o a la derecha, voltéalas en horizontal o en vertical y endereza una foto torcida con precisión de décimas de grado. Los JPEG que solo se giran o voltean conservan todos sus píxeles: solo cambia su etiqueta de orientación. Varias imágenes a la vez.',
  keywords:
    'rotar imagen girar foto 90 grados voltear imagen espejo enderezar foto nivelar horizonte foto de lado girar imagen al revés rotación jpeg sin pérdida',
  underTheHood:
    'Los giros de 90° y los volteos son exactos: son las ocho orientaciones EXIF, combinadas con la que ya tiene tu foto. En un JPEG que sigue siendo JPEG y sin enderezar, solo se reescribe esa etiqueta de orientación (o se añade un pequeño bloque EXIF), así que los datos de la imagen no se tocan; todos los navegadores, móviles y apps de fotos actuales la respetan. Todo lo demás se dibuja en un lienzo en un proceso en segundo plano, con suavizado de alta calidad al enderezar, y se vuelve a codificar con MozJPEG, libwebp, libavif u OxiPNG.',
  add: 'Añadir imágenes',
  run: 'Aplicar',
  drop: 'Suelta las imágenes aquí',
  preview: 'Vista previa de la primera imagen',
  left: 'Girar 90° a la izquierda',
  right: 'Girar 90° a la derecha',
  flipH: 'Voltear en horizontal',
  flipV: 'Voltear en vertical',
  reset: 'Restablecer',
  straighten: 'Enderezar',
  angle: 'Ángulo',
  corners: 'Esquinas',
  crop: 'Recortar para llenar',
  expand: 'Mantener la imagen entera',
  cropHint: 'Recorta los bordes para que no queden esquinas vacías. Las proporciones no cambian.',
  expandHint: 'Agranda el lienzo. Las esquinas vacías son transparentes, o blancas en JPEG.',
  lossless: 'Sin pérdida para JPEG al solo girar o voltear',
  losslessHint: 'Los píxeles no se vuelven a comprimir; solo cambia la etiqueta de orientación. Algunos programas muy antiguos la ignoran.',
  losslessOff: 'Enderezar o cambiar de formato requiere volver a codificar, así que esta vez los JPEG se recomprimen.',
  losslessNote: 'sin pérdida',
  format: 'Formato',
  same: 'Igual que el original',
  quality: 'Calidad',
  resultAlt: 'Imagen girada',
  errors: {
    decode: 'No se pudo leer esta imagen. Puede estar dañada o usar una codificación poco común.',
    tooLarge: 'La imagen es demasiado grande para procesarla en un navegador (más de 100 megapíxeles).',
    encode: 'No se pudo escribir este formato. Prueba con otro.',
  },
} as const satisfies Messages;
