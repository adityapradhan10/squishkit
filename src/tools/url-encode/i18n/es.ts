import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Codificar y decodificar URL',
  short: 'Codifica texto con porcentajes para URL, o decodifica texto tipo %20',
  description: 'Codifica texto con porcentajes para la consulta o la ruta de una URL, una URL completa o datos de formulario, o decodifícalo. Funciona con cualquier idioma y emoji.',
  keywords: 'codificar url decodificar codificación porcentual urlencode urldecode encodeURIComponent query string %20',
  underTheHood: 'El texto se convierte en bytes UTF-8, y cada byte que no está permitido en esa parte de la URL pasa a %XX, según el RFC 3986. Al decodificar se indica dónde empieza una secuencia % rota.',
  mode: 'Modo',
  encode: 'Codificar',
  decode: 'Decodificar',
  inputEncode: 'Texto para codificar',
  inputDecode: 'Texto para decodificar',
  placeholder: 'Escribe o pega texto.',
  exampleEncode: 'nombre=Zoë & amigos/100% seguro?',
  exampleDecode: 'nombre%3DZo%C3%AB%20%26%20amigos%2F100%25%20seguro%3F',
  scope: 'Codificar como',
  component: 'Parte de una URL',
  url: 'Una URL completa',
  form: 'Datos de formulario',
  hints: {
    component: 'Para un valor de consulta o un tramo de ruta: también codifica / ? & = # y similares.',
    url: 'Mantiene los caracteres que dan estructura a la URL (: / ? & = #).',
    form: 'Como parte de una URL, pero los espacios pasan a +, como en los formularios HTML enviados.',
  },
  invalid: 'Secuencia % rota en el carácter {position}.',
  empty: 'El resultado aparece aquí.',
} as const satisfies Messages;
