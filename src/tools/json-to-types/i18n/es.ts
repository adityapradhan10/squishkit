import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'JSON a tipos',
  short: 'Genera tipos de TypeScript, Zod, Go, Rust o Python a partir de una muestra JSON',
  description: 'Pega una muestra JSON y obtén las definiciones de tipos: interfaces de TypeScript, un esquema Zod, structs de Go con etiquetas json, structs de Rust con serde o TypedDicts de Python. Los campos que faltan en algunos elementos de una lista pasan a ser opcionales.',
  keywords: 'json a typescript json a interfaz ts json a zod json a struct go json a rust serde json a python typeddict generar tipos desde json',
  underTheHood: 'Nuestro propio generador combina cada valor de la muestra en una sola forma: un campo que falta en algunos elementos de una lista se vuelve opcional, null lo hace anulable, 1 junto a 1.5 se convierte en decimal y los objetos con los mismos campos comparten un tipo. Las claves raras siguen funcionando: entre comillas en TypeScript, etiquetas json en Go, renombres de serde en Rust y la forma funcional de TypedDict en Python. Las pruebas compilan el TypeScript, ejecutan el esquema Zod contra la muestra y ejecutan el Python; el resultado de Go y Rust solo se comprueba como texto.',
  input: 'JSON',
  placeholder: 'Pega una muestra JSON o suelta un archivo .json…',
  language: 'Lenguaje',
  rootName: 'Nombre del tipo raíz',
  rootHint: 'Los tipos anidados toman el nombre de su clave.',
  empty: 'Pega una muestra JSON para generar tipos.',
  badJson: 'esto no es JSON válido',
  made: '{count, plural, =0 {No hacen falta tipos de objeto} one {# tipo} other {# tipos}}',
  listHint: 'El nivel superior es una lista, así que el tipo raíz describe un elemento y se añade un tipo …List para la lista completa.',
  notes: {
    typescript: 'unknown significa que la muestra no tenía ningún valor del que aprender (lista vacía o solo null).',
    zod: 'Necesita zod (npm install zod). Funciona con Zod 3 y 4.',
    go: 'Los campos opcionales y anulables son punteros; las listas mixtas son any. Añade tu propia línea package.',
    rust: 'Necesita serde con la función derive; se usa serde_json::Value para valores mixtos o desconocidos.',
    python: 'Python 3.11 o posterior (NotRequired y X | None).',
  },
} as const satisfies Messages;
