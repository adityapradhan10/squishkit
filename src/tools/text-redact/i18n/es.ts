import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Censurar texto',
  short: 'Oculta correos, teléfonos, números de tarjeta, identificaciones y nombres en un texto',
  description: 'Oculta datos personales en un texto antes de compartirlo: correos, teléfonos, números de tarjeta y de cuenta, números de identificación, direcciones IP, enlaces y los nombres o palabras que indiques.',
  keywords: 'censurar texto anonimizar ocultar datos personales enmascarar correo teléfono tarjeta de crédito iban dni quitar nombres',
  underTheHood:
    'Los números de tarjeta deben pasar la comprobación de Luhn y los IBAN la de mod-97, así que los dígitos al azar no se tocan. Los números de identificación cubren los formatos SSN de EE. UU., National Insurance del Reino Unido y PAN y Aadhaar de la India. Tus palabras se buscan sin distinguir mayúsculas.',
  input: 'Texto',
  placeholder: 'Pega el texto que quieres censurar, o suelta un archivo.',
  hide: 'Ocultar',
  kinds: {
    cards: 'Números de tarjeta',
    ibans: 'Números de cuenta (IBAN)',
    ids: 'Números de identificación (SSN, NI, PAN, Aadhaar)',
    emails: 'Correos electrónicos',
    urls: 'Enlaces',
    ips: 'Direcciones IP',
    phones: 'Teléfonos',
    custom: 'Tus palabras',
  },
  terms: 'Ocultar también estas palabras',
  termsHint: 'Nombres, lugares, nombres de proyectos… separados por comas.',
  style: 'Reemplazar por',
  styleLabel: 'Una etiqueta, como [EMAIL]',
  styleBlocks: 'Bloques ████',
  styleStars: 'Asteriscos *****',
  total: '{count, plural, =0 {No se encontró nada que ocultar} one {# elemento oculto} other {# elementos ocultos}}',
  check: 'Los patrones pueden pasar por alto cosas escritas de forma inusual. Lee el resultado antes de compartirlo.',
  empty: 'El texto censurado aparece aquí.',
} as const satisfies Messages;
