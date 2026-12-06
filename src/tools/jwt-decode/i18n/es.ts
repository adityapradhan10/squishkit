import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Decodificador de JWT',
  short: 'Lee la cabecera, las claims y la caducidad de un JSON Web Token',
  description: 'Pega un JSON Web Token para ver su cabecera y su contenido, y cuándo se emitió y caduca. El token nunca sale de esta pestaña.',
  keywords: 'jwt json web token decodificar decodificador bearer claims exp caducidad jws oauth',
  underTheHood:
    'El token se divide en sus tres partes y cada una se decodifica en base64url con las API del propio navegador. Solo lee el token: no comprueba la firma, porque para eso hace falta el secreto o la clave pública.',
  input: 'Token',
  placeholder: 'eyJhbGciOi…',
  decoded: 'Decodificado',
  empty: 'Pega un token para decodificarlo.',
  notVerified: 'La firma no se comprueba. Cualquiera puede crear un token con cualquier claim, así que no te fíes de estos valores si tu servidor no lo ha verificado.',
  statusLabel: 'Estado',
  algorithm: 'Algoritmo',
  header: 'Cabecera',
  payload: 'Contenido',
  status: {
    valid: 'No caducado',
    expired: 'Caducado',
    notYet: 'Aún no es válido',
    noExpiry: 'Sin fecha de caducidad',
  },
  claims: {
    iat: 'Emitido',
    nbf: 'Válido desde',
    exp: 'Caduca',
    iss: 'Emisor',
    sub: 'Sujeto',
    aud: 'Audiencia',
  },
  errors: {
    parts: 'Esto no es un JWT. Un token tiene tres partes separadas por puntos.',
    encrypted: 'Es un token cifrado (JWE). No se puede leer sin la clave de descifrado.',
    base64: 'Una parte del token no es base64url válido.',
    headerJson: 'La cabecera del token no es JSON válido.',
  },
} as const satisfies Messages;
