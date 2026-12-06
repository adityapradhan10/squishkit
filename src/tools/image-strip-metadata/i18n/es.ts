import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Quitar metadatos de fotos',
  short: 'Elimina la ubicación GPS, la cámara y otros datos ocultos de tus fotos',
  description:
    'Mira y elimina los datos ocultos de archivos JPEG, PNG y WebP: ubicación GPS, cámara y número de serie, fecha de la toma, programa de edición y prompts de IA. La imagen no se vuelve a codificar, así que la calidad no cambia.',
  keywords: 'quitar exif metadatos gps ubicación limpiar privacidad foto xmp iptc cámara número de serie fecha png texto prompt',
  underTheHood:
    'El archivo se reescribe bloque a bloque en segundo plano: se descartan los bloques de metadatos (EXIF, XMP, IPTC, comentarios, texto PNG) y los datos de la imagen se copian sin cambios. Sin decodificar ni perder calidad.',
  add: 'Añadir fotos',
  drop: 'Suelta las fotos aquí',
  keepOrientation: 'Conservar la rotación',
  keepOrientationHint: 'Los móviles guardan «gira esta foto» en los metadatos. Si lo conservas, la foto se verá derecha; no se conserva nada más.',
  keepIcc: 'Conservar el perfil de color',
  keepIccHint: 'El perfil de color hace que los colores se vean bien. No contiene datos personales.',
  foundIn: 'Encontrado en {name}',
  gpsWarn: 'Esta foto incluía el lugar exacto donde se tomó.',
  nothing: 'No se encontraron datos ocultos. El archivo ya estaba limpio.',
  nothingShort: 'nada encontrado',
  removedNote: 'eliminado: {list}',
  keptIcc: 'perfil de color',
  keptOrientation: 'rotación',
  fields: {
    gps: 'Ubicación GPS',
    camera: 'Cámara',
    lens: 'Objetivo',
    serial: 'Número de serie',
    taken: 'Fecha de la toma',
    author: 'Autor',
    software: 'Programa',
    text: 'Campos de texto',
    removed: 'Eliminado',
    kept: 'Conservado',
  },
  blocks: {
    exif: 'EXIF',
    xmp: 'XMP',
    iptc: 'IPTC',
    comment: 'comentario',
    text: 'campos de texto',
    time: 'hora de edición',
    icc: 'perfil de color',
    trailer: 'datos tras la imagen',
    other: 'otros bloques',
  },
  errors: {
    corrupt: 'Este archivo parece dañado o incompleto, así que no se pudo limpiar con seguridad.',
    unsupported: 'Este formato no es compatible aquí.',
  },
} as const satisfies Messages;
