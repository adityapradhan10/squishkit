import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Extraer correos, enlaces y más',
  short: 'Saca correos, URL, teléfonos, números, hashtags y @menciones de un texto',
  description: 'Pega cualquier texto para listar las direcciones de correo, enlaces, teléfonos, números, hashtags o @menciones que contiene, sin duplicados si quieres.',
  keywords: 'extraer correos extraer urls enlaces teléfonos hashtags menciones números de un texto extractor de emails lista',
  underTheHood: 'Patrones sencillos y documentados se aplican mientras escribes. Los teléfonos necesitan de 7 a 15 dígitos y se omiten las fechas; los números se listan tal como están escritos, en cualquier sistema de dígitos.',
  input: 'Texto',
  placeholder: 'Pega texto, HTML o un CSV, o suelta un archivo.',
  options: 'Opciones',
  unique: 'Quitar duplicados',
  sort: 'Ordenar A → Z',
  find: 'Buscar',
  kinds: {
    emails: 'Correos',
    urls: 'Enlaces',
    phones: 'Teléfonos',
    numbers: 'Números',
    hashtags: 'Hashtags',
    mentions: '@menciones',
  },
  found: '{count, plural, =0 {No se encontró nada} one {# encontrado} other {# encontrados}}',
  empty: 'Lo que se encuentre aparece aquí.',
} as const satisfies Messages;
