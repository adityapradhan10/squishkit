import { describe, expect, it } from 'vitest';
import { decodeJwt, relativeParts } from './logic';

const b64url = (s: string) => Buffer.from(s, 'utf8').toString('base64url');
const make = (header: object, payload: object | string, sig = 'c2ln') =>
  `${b64url(JSON.stringify(header))}.${b64url(typeof payload === 'string' ? payload : JSON.stringify(payload))}.${sig}`;

// The well-known jwt.io example token.
const EXAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

describe('decodeJwt', () => {
  it('decodes header, payload and time claims', () => {
    const r = decodeJwt(EXAMPLE);
    expect(r.ok).toBe(true);
    if (r.ok !== true) return;
    expect(r.value.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(r.value.payload).toEqual({ sub: '1234567890', name: 'John Doe', iat: 1516239022 });
    expect(r.value.times).toEqual([{ name: 'iat', date: new Date(1516239022 * 1000) }]);
    expect(r.value.status).toBe('noExpiry');
  });
  it('accepts a Bearer prefix and line breaks', () => {
    expect(decodeJwt(`Bearer ${EXAMPLE.slice(0, 40)}\n${EXAMPLE.slice(40)}`).ok).toBe(true);
  });
  it('knows expired and not-yet-valid tokens', () => {
    const now = 1_700_000_000_000;
    const at = (o: object) => {
      const r = decodeJwt(make({ alg: 'none' }, o), now);
      return r.ok === true ? r.value.status : r;
    };
    expect(at({ exp: now / 1000 - 1 })).toBe('expired');
    expect(at({ exp: now / 1000 + 60 })).toBe('valid');
    expect(at({ nbf: now / 1000 + 60, exp: now / 1000 + 120 })).toBe('notYet');
  });
  it('decodes UTF-8 claims', () => {
    const r = decodeJwt(make({ alg: 'HS256' }, { name: 'अदिति', city: 'القاهرة', note: '你好' }));
    expect(r.ok === true && r.value.payload).toEqual({ name: 'अदिति', city: 'القاهرة', note: '你好' });
  });
  it('shows non-JSON payloads as text', () => {
    const r = decodeJwt(make({ alg: 'HS256' }, 'plain payload'));
    expect(r.ok === true && r.value.payloadText).toBe('plain payload');
  });
  it('reports broken tokens', () => {
    expect(decodeJwt('abc')).toEqual({ ok: false, error: 'parts' });
    expect(decodeJwt('a.b.c.d.e')).toEqual({ ok: false, error: 'encrypted' });
    expect(decodeJwt('@@.e30.x')).toEqual({ ok: false, error: 'base64' });
    expect(decodeJwt(`${b64url('not json')}.e30.x`)).toEqual({ ok: false, error: 'headerJson' });
    expect(decodeJwt(make({ alg: 'RSA-OAEP', enc: 'A256GCM' }, {}))).toEqual({ ok: false, error: 'encrypted' });
    expect(decodeJwt('   ')).toEqual({ ok: 'empty' });
  });
});

describe('relativeParts', () => {
  it('picks a sensible unit', () => {
    expect(relativeParts(-90_000)).toEqual([-2, 'minute']);
    expect(relativeParts(3 * 3600e3)).toEqual([3, 'hour']);
    expect(relativeParts(-40 * 24 * 3600e3)).toEqual([-1, 'month']);
    expect(relativeParts(5000)).toEqual([5, 'second']);
  });
});
