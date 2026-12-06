import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Contador de palabras y caracteres',
  short: 'Palabras, caracteres, frases y tiempo de lectura',
  description: 'Cuenta palabras, caracteres, frases, párrafos y líneas, y calcula el tiempo de lectura. Funciona con todos los idiomas, incluso los que no usan espacios.',
  keywords: 'contador de palabras contar caracteres letras frases párrafos tiempo de lectura redacción',
  underTheHood:
    'El recuento usa Intl.Segmenter del navegador, que sigue las reglas de Unicode para palabras, caracteres y frases en cada idioma. El tiempo de lectura supone 238 palabras por minuto; el de habla, 150.',
  input: 'Texto',
  placeholder: 'Escribe o pega texto, o suelta un archivo .txt.',
  counts: 'Recuento',
  words: 'Palabras',
  characters: 'Caracteres',
  charactersNoSpaces: 'Caracteres sin espacios',
  sentences: 'Frases',
  paragraphs: 'Párrafos',
  lines: 'Líneas',
  reading: 'Tiempo de lectura',
  speaking: 'Tiempo hablando',
} as const satisfies Messages;
