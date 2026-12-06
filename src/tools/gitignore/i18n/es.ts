import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Generador de .gitignore',
  short: 'Crea un .gitignore con las plantillas oficiales de GitHub para tus lenguajes, frameworks, editores y sistema operativo',
  description: 'Elige los lenguajes, frameworks, editores y sistemas operativos que usas y obtén un único .gitignore combinado, creado a partir de la colección oficial de plantillas de GitHub. Los patrones repetidos se eliminan y puedes añadir tus propias reglas al final.',
  keywords: 'generador gitignore crear archivo gitignore plantilla gitignore node python java unity visual studio code macos ds_store git ignore online',
  underTheHood: 'Las plantillas son una copia de la colección github/gitignore de GitHub (CC0, dominio público) incluida en esta página, así que no se descarga nada mientras la usas. La versión exacta aparece debajo del resultado. Cada plantilla conserva sus comentarios bajo un encabezado ### Nombre ###. Al quitar duplicados, se omite un patrón que ya apareció, salvo que haya una regla ! entre las dos copias, porque entonces el orden importa y se conservan ambas.',
  popular: 'Populares',
  search: 'Buscar plantillas',
  searchPlaceholder: 'Node, Python, Unity, vscode…',
  count: '{count, plural, =0 {Ninguna plantilla coincide} one {# plantilla} other {# plantillas}}',
  templates: 'Plantillas',
  language: 'Lenguaje o framework',
  global: 'Editor, sistema o herramienta',
  noMatch: 'No hay coincidencias. Prueba un nombre más corto o un lenguaje como «js» o «csharp».',
  selected: '{count, plural, one {# seleccionada} other {# seleccionadas}}',
  remove: 'Quitar {name}',
  custom: 'Tus propias reglas',
  customHint: 'Se añaden al final, después de las plantillas. Un patrón por línea.',
  dedupe: 'Quitar patrones repetidos',
  empty: 'Elige al menos una plantilla o añade tus propias reglas.',
  made: '{count, plural, =0 {Solo tus reglas} one {# plantilla combinada} other {# plantillas combinadas}}',
  removed: '{count, plural, one {# repetición eliminada} other {# repeticiones eliminadas}}',
  rename: 'Algunos navegadores guardan la descarga sin el punto inicial. Si es tu caso, renómbrala a .gitignore.',
  source: 'Plantillas de github/gitignore, versión {commit} del {date}',
  loadFailed: 'No se pudieron cargar las plantillas. Recarga la página e inténtalo de nuevo.',
} as const satisfies Messages;
