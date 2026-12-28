import type { Messages } from './en';
/** Machine-translated. */
export default {
  title: 'Formateador y validador de XML',
  short: 'Aplica sangría y detecta errores de sintaxis',
  description: 'Comprueba si el XML está bien formado y aplica sangría sin alterar el contenido mixto.',
  keywords: 'xml formato validar sangría',
  underTheHood:
    'El navegador comprueba el XML localmente. Se añaden dos espacios por nivel y se conservan los elementos con texto, CDATA o xml:space. No se validan esquemas ni se procesan DTD.',
  placeholder: 'Pega XML o abre un archivo XML.',
  empty: 'Aquí aparecerá el XML formateado.',
  valid: 'XML bien formado',
  invalid: 'XML mal formado. Revisa las etiquetas de cierre, las comillas y los caracteres de escape.',
  doctype: 'No se admiten documentos con una declaración DOCTYPE.',
  limit: 'El documento es demasiado grande o tiene demasiados niveles.',
  input: 'XML',
} as const satisfies Messages;
