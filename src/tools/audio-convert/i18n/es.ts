import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Convertir audio',
  short: 'Pasa archivos M4A, OGG, FLAC, WAV y otros a MP3, WAV, FLAC, Opus o AAC, muchos a la vez',
  description:
    'Convierte un audio que no se reproduce o no se puede subir en un archivo que sí. Añade uno o muchos archivos (M4A, AAC, OGG, Opus, FLAC, WAV, MP3 y más), elige MP3, WAV, FLAC, Opus o AAC y descárgalos uno a uno o en un ZIP. Los títulos, artistas y portadas se conservan. Tus archivos nunca salen de tu dispositivo.',
  keywords:
    'convertir audio conversor de audio m4a a mp3 ogg a mp3 flac a mp3 wav a mp3 opus a mp3 aac a mp3 mp3 a wav flac a wav wav a flac nota de voz mensaje de voz whatsapp convertidor mp3 por lotes',
  underTheHood:
    'Mediabunny lee cada archivo en un worker en segundo plano, por partes. El sonido que ya está en el formato elegido se copia, no se vuelve a codificar. El MP3 se codifica con LAME (un codificador LGPL) y el FLAC con libFLAC, cada uno en un archivo aparte que solo se carga cuando hace falta; el WAV se escribe directamente; AAC y Opus usan los codificadores WebCodecs de tu navegador, si los tiene. No se pueden abrir archivos WMA, AIFF ni protegidos contra copia.',
  add: 'Añadir archivos de audio',
  drop: 'Suelta archivos de audio aquí',
  run: 'Convertir',
  loading: 'Leyendo el archivo…',
  filesTitle: 'Qué pasa con cada archivo',
  channelCount: '{count, plural, =1 {Mono} =2 {Estéreo} one {# canal} other {# canales}}',
  hz: '{value} Hz',
  bits: '{value} bits',
  unknown: 'desconocido',
  keep: 'Ya es {format}, así que se queda como está',
  copy: 'Copiado a {format} sin pérdida de calidad',
  encode: 'Convertido a {details}',
  convertTo: 'Convertir a',
  about: {
    mp3: 'Se reproduce en casi cualquier sitio.',
    wav: 'Sin comprimir: no se pierde nada, pero los archivos son grandes. Bueno para editar.',
    flac: 'Comprimido sin pérdida: más pequeño que WAV, pero no todos los dispositivos lo reproducen.',
    opus: 'Suena bien con poco tamaño. Algunos dispositivos y aplicaciones antiguos no lo reproducen.',
    aac: 'Un archivo M4A, que se reproduce en casi todos los teléfonos y ordenadores.',
  },
  blocked: '{formats}: {reason}',
  quality: 'Calidad',
  shrink: 'Volver a codificar también los archivos que ya son {format}, si así ocupan menos',
  notes: {
    lossless:
      'WAV y FLAC no pueden recuperar la calidad que los archivos MP3, AAC, Ogg y similares ya han perdido. Los archivos serán más grandes, no mejores.',
    stereo: 'El sonido envolvente se mezcla en estéreo.',
    depth: 'El sonido de 32 bits se guarda a 24 bits, el máximo que escribe este codificador FLAC.',
    video:
      'Solo se conserva la pista de audio principal, sin vídeo. Para elegir otra pista, usa la herramienta «Extraer audio de un vídeo».',
    tags: 'Se conservan el título, el artista, el álbum y la portada. Los capítulos y las etiquetas poco comunes pueden perderse.',
    wavTags:
      'Se conservan el título, el artista, el álbum y la portada, pero muchos reproductores no los muestran en archivos WAV. Los capítulos y las etiquetas poco comunes pueden perderse.',
  },
  lame: 'El MP3 se crea con LAME, un codificador libre con licencia LGPL. Solo se carga cuando hace falta.',
  lameLink: 'Código fuente de LAME 3.100',
  resultLabel: 'Audio convertido',
  noPreview: 'Tu navegador no puede reproducir este audio, así que no hay vista previa. Aun así puedes descargarlo.',
  errors: {
    unreadable: 'No se pudo leer este archivo como audio. Puede estar dañado o incompleto.',
    noAudio: 'Este archivo no tiene sonido, así que no hay nada que convertir.',
    unknown: 'El sonido está en un formato que esta herramienta no conoce, o el archivo está protegido contra copia.',
    noDecoder: 'Este navegador no puede descodificar este tipo de sonido. Puede que otro sí.',
    noEncoder: 'Este navegador no puede crear este formato. Puede que otro sí.',
    tooLong: 'La grabación es demasiado larga para este formato: el resultado no cabría en la memoria. Elige MP3.',
    failed:
      'La conversión ha fallado. El archivo puede estar dañado o quizá este navegador no pueda con él. Prueba otro formato u otro navegador.',
  },
} as const satisfies Messages;
