import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Generador de UUID y ULID',
  short: 'UUID v4 aleatorios, UUID v7 ordenados por tiempo y ULID',
  description: 'Genera en bloque UUID aleatorios (v4), UUID ordenados por tiempo (v7) o ULID, y cópialos o descárgalos.',
  keywords: 'uuid guid ulid identificador único aleatorio v4 v7 generar',
  underTheHood:
    'Los identificadores se crean con el generador criptográfico de números aleatorios del navegador (crypto.getRandomValues). UUID v7 y ULID siguen el RFC 9562 y la especificación ULID, y mantienen el orden aunque se creen varios en el mismo milisegundo.',
  kind: 'Tipo',
  uuid4: 'UUID v4 (aleatorio)',
  uuid7: 'UUID v7 (ordenado por tiempo)',
  uuid4Hint: '122 bits aleatorios. La opción habitual cuando el orden no importa.',
  uuid7Hint: 'Empieza con la hora actual, así que los nuevos se ordenan después de los antiguos. Útil como clave de base de datos.',
  ulidHint: '26 caracteres, primero la hora, sin guiones. Se ordena por fecha de creación.',
  upper: 'Mayúsculas',
  hyphens: 'Incluir guiones',
} as const satisfies Messages;
