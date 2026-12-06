import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Codificar y decodificar Base64',
  short: 'Texto o archivos a Base64 y de vuelta, estándar o apto para URL',
  description: 'Codifica texto o cualquier archivo en Base64 (o una URL data:), o decodifica Base64 a texto o a un archivo descargable. Admite Base64 apto para URL y relleno ausente.',
  keywords: 'base64 codificar decodificar base64url data url convertir archivo a base64 imagen a base64 atob btoa',
  underTheHood:
    'El texto se codifica en UTF-8, así que funciona cualquier idioma. Los archivos se leen como bytes sin procesar. Al decodificar se aceptan ambos alfabetos, saltos de línea y relleno «=» ausente, y se reconocen los tipos de archivo comunes por sus primeros bytes.',
  mode: 'Modo',
  encode: 'Codificar',
  decode: 'Decodificar',
  options: 'Opciones',
  inputEncode: 'Texto para codificar',
  inputDecode: 'Base64 para decodificar',
  placeholderEncode: 'Escribe o pega texto, o suelta cualquier archivo.',
  placeholderDecode: 'Pega Base64 o una URL data:.',
  urlSafe: 'Apto para URL (- y _ en vez de + y /, sin relleno)',
  wrap: 'Saltos de línea cada 76 caracteres',
  dataUrl: 'Como URL data:',
  fileHint: 'Para codificar un archivo, suéltalo en cualquier parte de la página o elígelo arriba.',
  removeFile: 'Quitar archivo',
  invalid: 'Esto no es Base64 válido (problema en el carácter {position}).',
  binary: 'Datos binarios: {type}, {size}',
  unknownType: 'tipo desconocido',
  previewAlt: 'Imagen decodificada',
  empty: 'El resultado aparece aquí.',
} as const satisfies Messages;
