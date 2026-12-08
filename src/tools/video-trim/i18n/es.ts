import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Recortar vídeo',
  short: 'Corta un fragmento de un vídeo MP4, MOV, WebM o MKV, rápido o al fotograma exacto',
  description:
    'Elige dónde empieza y dónde termina el fragmento y guarda solo esa parte del vídeo. El corte rápido copia el vídeo tal cual, sin perder calidad; el corte exacto lo vuelve a codificar para empezar justo en el fotograma elegido. MP4, MOV, WebM y MKV conservan su formato.',
  keywords: 'recortar vídeo cortar vídeo fragmento acortar vídeo cortador de vídeo dividir mp4 cortar webm cortar mov mkv inicio fin',
  underTheHood:
    'Mediabunny lee el vídeo en un proceso en segundo plano, por partes, y escribe el fragmento en el mismo contenedor. El corte rápido copia el vídeo comprimido, así que empieza en el fotograma clave anterior o igual a tu inicio. El corte exacto decodifica y vuelve a codificar la imagen con el codificador WebCodecs del navegador; el sonido se copia en ambos casos.',
  add: 'Añadir un vídeo',
  drop: 'Suelta un vídeo aquí',
  run: 'Recortar',
  loading: 'Leyendo el vídeo…',
  noPreview: 'Tu navegador no puede reproducir este vídeo, así que no hay vista previa. Aun así puedes recortarlo escribiendo los tiempos.',
  range: 'Fragmento',
  start: 'Inicio',
  end: 'Fin',
  timeHint: 'Minutos:segundos, como 1:05,5',
  setStart: 'Empezar aquí',
  setEnd: 'Terminar aquí',
  length: 'Fragmento: {length} de {total}',
  mode: 'Corte',
  fast: 'Rápido, sin pérdida',
  exact: 'Fotograma exacto',
  notes: {
    fastSnap: 'El corte rápido empieza en {time}, el fotograma clave anterior a tu inicio. Elige «Fotograma exacto» para empezar justo ahí.',
    fastOnKey: 'Tu inicio cae en un fotograma clave, así que el corte rápido empieza exactamente ahí.',
    exactNote: 'Recodificar es más lento y puede perder un poco de calidad. El sonido se copia tal cual.',
  },
  exactOff: {
    noWebCodecs: 'Los cortes exactos necesitan WebCodecs, que este navegador no tiene. Los cortes rápidos sí funcionan.',
    noDecoder: 'Este navegador no puede decodificar el formato de este vídeo, así que no puede recodificarlo. Los cortes rápidos sí funcionan.',
    noEncoder: 'Este navegador no puede codificar vídeo para este tipo de archivo, así que no hay cortes exactos. Los cortes rápidos sí funcionan.',
  },
  note: '{start} – {end}',
  resultLabel: 'Vídeo recortado',
  errors: {
    time: 'Escribe un tiempo como 1:05 o 1:05,250.',
    order: 'El inicio debe ser anterior al fin.',
    bounds: 'Los tiempos deben estar dentro del vídeo, de 0:00 a {duration}.',
    unreadable: 'Este archivo no se pudo leer como vídeo. Puede estar dañado o incompleto.',
    noVideo: 'Este archivo no tiene pista de vídeo. Aquí no se pueden recortar archivos solo de audio.',
    copy: 'Este vídeo no se puede cortar sin recodificarlo. Prueba «Fotograma exacto».',
    encode: 'La recodificación del vídeo falló en este navegador. Prueba el corte rápido.',
    audio: 'No se pudo conservar el sonido en este navegador. Prueba el corte rápido.',
  },
} as const satisfies Messages;
