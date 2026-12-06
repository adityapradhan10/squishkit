import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Limpiador de texto',
  short: 'Arregla espacios, saltos de línea, comillas tipográficas y caracteres ocultos',
  description: 'Limpia texto copiado: quita caracteres ocultos y espacios de más, arregla saltos de línea y líneas en blanco, endereza comillas tipográficas y quita tildes.',
  keywords: 'limpiar texto quitar espacios saltos de línea líneas en blanco caracteres invisibles ancho cero comillas tipográficas quitar tildes',
  underTheHood:
    'Cada regla es un reemplazo pequeño y documentado que se aplica mientras escribes. Los unificadores de ancho cero nunca se quitan, porque el hindi, el árabe y los emojis los necesitan, y solo se quitan tildes latinas, griegas y cirílicas.',
  input: 'Texto',
  placeholder: 'Pega el texto que quieres limpiar, o suelta un archivo .txt.',
  fix: 'Arreglar',
  rules: {
    lineEndings: 'Finales de línea de Windows y Mac antiguos',
    invisible: 'Caracteres ocultos (espacios de ancho cero, BOM, guiones suaves, marcas de dirección)',
    spaces: 'Espacios de no separación y otros espacios raros',
    trimLines: 'Espacios al principio y al final de las líneas',
    collapseSpaces: 'Espacios repetidos entre palabras',
    quotes: 'Comillas tipográficas, rayas y … a ASCII simple',
    accents: 'Quitar tildes (é → e)',
    joinLines: 'Unir líneas cortadas en párrafos',
  },
  blankLines: 'Líneas en blanco',
  blankKeep: 'Mantener',
  blankCollapse: 'Como mucho una seguida',
  blankRemove: 'Quitar todas',
  changes: 'Cambios',
  changed: {
    lineEndings: '{count, plural, one {# final de línea cambiado} other {# finales de línea cambiados}}',
    invisible: '{count, plural, one {# carácter oculto quitado} other {# caracteres ocultos quitados}}',
    spaces: '{count, plural, one {# espacio raro sustituido} other {# espacios raros sustituidos}}',
    trimLines: '{count, plural, one {Espacios recortados en # borde de línea} other {Espacios recortados en # bordes de línea}}',
    collapseSpaces: '{count, plural, one {# grupo de espacios reducido} other {# grupos de espacios reducidos}}',
    quotes: '{count, plural, one {# comilla o raya enderezada} other {# comillas y rayas enderezadas}}',
    accents: '{count, plural, one {# tilde quitada} other {# tildes quitadas}}',
    joinLines: '{count, plural, one {# salto de línea unido} other {# saltos de línea unidos}}',
    blankLines: '{count, plural, one {# grupo de líneas en blanco quitado} other {# grupos de líneas en blanco quitados}}',
  },
  nothing: 'No hay nada que arreglar con estos ajustes.',
  empty: 'El texto limpio aparece aquí.',
} as const satisfies Messages;
