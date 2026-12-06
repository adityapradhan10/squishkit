import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Conversor de bases numéricas',
  short: 'Binario, octal, decimal, hexadecimal y cualquier base de 2 a 36',
  description: 'Convierte números enteros de cualquier tamaño entre binario, octal, decimal, hexadecimal y cualquier base de 2 a 36, con complemento a dos para los negativos.',
  keywords: 'conversor de bases binario decimal hexadecimal octal base 36 convertir binario a hex complemento a dos',
  underTheHood: 'Los números se leen como BigInt, así que no hay límite de tamaño ni redondeo. Se detectan prefijos como 0x, 0b y 0o, y se ignoran los espacios, guiones bajos y comas entre dígitos.',
  number: 'Número',
  from: 'Escrito en',
  auto: 'Detectar (0x, 0b, 0o o decimal)',
  binary: 'Binario',
  octal: 'Octal',
  decimal: 'Decimal',
  hex: 'Hexadecimal',
  other: 'Otra base',
  fromBase: 'Base de entrada',
  alsoBase: 'Mostrar también la base',
  baseN: 'Base {n}',
  group: 'Agrupar dígitos',
  twos: 'Complemento a dos, {bits} bits ({base})',
  badDigit: 'El carácter {position} no es un dígito en esta base.',
  badBase: 'La base debe estar entre 2 y 36.',
  empty: 'Escribe un número para convertirlo.',
  note: 'Solo números enteros; las fracciones no se convierten.',
} as const satisfies Messages;
