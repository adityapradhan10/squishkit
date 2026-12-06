import type { Widen } from '../../../i18n/types';

const en = {
  title: 'JWT decoder',
  short: 'Read a JSON Web Token’s header, claims and expiry',
  description: 'Paste a JSON Web Token to see its header and payload, and when it was issued and expires. The token never leaves this tab.',
  keywords: 'jwt json web token decode decoder bearer claims exp expiry jws oauth',
  underTheHood:
    'The token is split into its three parts and each is base64url-decoded with the browser’s own APIs. This only reads the token: it doesn’t check the signature, because that needs the secret or public key.',
  input: 'Token',
  placeholder: 'eyJhbGciOi…',
  decoded: 'Decoded',
  empty: 'Paste a token to decode it.',
  notVerified: 'The signature is not checked. Anyone can create a token with any claims, so don’t trust these values unless your server has verified it.',
  statusLabel: 'Status',
  algorithm: 'Algorithm',
  header: 'Header',
  payload: 'Payload',
  status: {
    valid: 'Not expired',
    expired: 'Expired',
    notYet: 'Not valid yet',
    noExpiry: 'No expiry date',
  },
  claims: {
    iat: 'Issued at',
    nbf: 'Not before',
    exp: 'Expires',
    iss: 'Issuer',
    sub: 'Subject',
    aud: 'Audience',
  },
  errors: {
    parts: 'This isn’t a JWT. A token has three parts separated by dots.',
    encrypted: 'This is an encrypted token (JWE). It can’t be read without the decryption key.',
    base64: 'A part of the token isn’t valid base64url.',
    headerJson: 'The token header isn’t valid JSON.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
