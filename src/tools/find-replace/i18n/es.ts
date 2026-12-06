import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Buscar y reemplazar',
  short: 'Reemplaza texto con varias reglas, simples o regex',
  description: 'Busca y reemplaza texto con una o más reglas aplicadas en orden. Distingue palabras completas o mayúsculas, o usa expresiones regulares con grupos.',
  keywords: 'buscar y reemplazar sustituir texto regex expresión regular reemplazo masivo varias reglas',
  underTheHood:
    'Las reglas se aplican en orden en un worker en segundo plano, así que un patrón que tarda demasiado se detiene a los 3 segundos en vez de congelar la página. Las expresiones regulares usan la sintaxis de JavaScript con Unicode activado, y ^ y $ coinciden en cada línea.',
  input: 'Texto',
  placeholder: 'Pega texto, o suelta un archivo de texto.',
  rules: 'Reglas',
  find: 'Buscar',
  findN: 'Regla {n}',
  replace: 'Reemplazar por',
  replaceHint: 'Usa $1 o $<name> para los grupos, $& para la coincidencia y \\n para un salto de línea.',
  matchCase: 'Distinguir mayúsculas',
  wholeWord: 'Palabras completas',
  regex: 'Expresión regular',
  addRule: 'Añadir una regla',
  removeRule: 'Quitar la regla {n}',
  count: '{count, plural, =0 {Sin coincidencias} one {# reemplazo} other {# reemplazos}}',
  badPattern: 'Patrón no válido: {message}',
  timeout: 'Este patrón tardó más de 3 segundos y se detuvo. Los patrones con repeticiones anidadas como (a+)+ pueden no terminar nunca con algunos textos; prueba uno más sencillo.',
  empty: 'El resultado aparece aquí.',
} as const satisfies Messages;
