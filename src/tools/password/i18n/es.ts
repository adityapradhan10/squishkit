import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Generador de contraseñas',
  short: 'Contraseñas aleatorias fuertes con los caracteres que elijas y su fuerza en bits',
  description: 'Crea contraseñas aleatorias fuertes de cualquier longitud con minúsculas, mayúsculas, dígitos y símbolos, deja fuera caracteres parecidos o prohibidos y mira lo fuertes que son.',
  keywords: 'generador de contraseñas contraseña aleatoria contraseña segura contraseña fuerte símbolos números longitud entropía',
  underTheHood: 'Cada carácter sale del generador aleatorio criptográfico de tu navegador (crypto.getRandomValues), con muestreo por rechazo para que ninguno salga más que otro. «Al menos uno de cada grupo» vuelve a generar la contraseña entera hasta que cumple, así todas las válidas siguen siendo igual de probables. No se guarda ni se envía nada; al cerrar la pestaña desaparecen.',
  length: 'Longitud',
  lengthHint: 'De 4 a 128 caracteres. 16 o más es un buen punto de partida.',
  characters: 'Caracteres',
  sets: { lower: 'Minúsculas (a–z)', upper: 'Mayúsculas (A–Z)', digits: 'Dígitos (0–9)', symbols: 'Símbolos (!@#$…)' },
  rules: 'Reglas',
  requireEach: 'Al menos uno de cada grupo elegido',
  avoidLookAlikes: 'Evitar caracteres parecidos (I l 1 | O 0 o y comillas)',
  exclude: 'No usar nunca estos caracteres',
  excludeHint: 'Para sitios que rechazan algunos símbolos. Escríbelos sin espacios, p. ej. <>"\'',
  results: 'Contraseñas',
  strength: '{strength} · unos {bits} bits cada una',
  strengths: { weak: 'Débil', fair: 'Aceptable', strong: 'Fuerte', veryStrong: 'Muy fuerte' },
  noChars: 'No quedan caracteres para elegir. Activa un grupo o excluye menos caracteres.',
} as const satisfies Messages;
