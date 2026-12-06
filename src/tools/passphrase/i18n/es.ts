import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Generador de frases de contraseña',
  short: 'Frases de contraseña de varias palabras aleatorias (diceware), fuertes y fáciles de escribir',
  description: 'Crea frases de contraseña al estilo diceware con palabras inglesas al azar: largas, fuertes y mucho más fáciles de recordar y escribir que un revoltijo de símbolos.',
  keywords: 'generador de frases de contraseña passphrase diceware palabras aleatorias contraseña fácil de recordar lista de palabras eff',
  underTheHood: 'Las palabras salen del generador aleatorio criptográfico de tu navegador, de la EFF Large Wordlist (7776 palabras, CC BY 3.0 US, de la Electronic Frontier Foundation), así que cada palabra aporta unos 12,9 bits. La fuerza supone que el atacante conoce la lista y tus ajustes; viene solo de las elecciones al azar. Por ahora la lista solo está en inglés. No se guarda ni se envía nada.',
  words: 'Número de palabras',
  wordsHint: 'De 3 a 20. Seis palabras es un buen punto de partida.',
  separator: 'Entre palabras',
  separators: { space: 'Espacio', hyphen: 'Guion (-)', dot: 'Punto (.)', underscore: 'Guion bajo (_)', none: 'Nada' },
  extras: 'Extras',
  capitalize: 'Mayúscula inicial en cada palabra',
  addDigit: 'Añadir un dígito a una palabra (para sitios que lo exigen)',
  results: 'Frases de contraseña',
  strength: '{strength} · unos {bits} bits cada una',
  strengths: { weak: 'Débil', fair: 'Aceptable', strong: 'Fuerte', veryStrong: 'Muy fuerte' },
} as const satisfies Messages;
