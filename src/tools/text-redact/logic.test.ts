import { describe, expect, it } from 'vitest';
import { ibanValid, luhn } from '../../lib/text-patterns';
import { kinds, redact, type RedactKind, type RedactOptions } from './logic';

const all = Object.fromEntries(kinds.map((k) => [k, true])) as Record<RedactKind, boolean>;
const opts = (o: Partial<RedactOptions> = {}): RedactOptions => ({ kinds: all, terms: '', style: 'label', ...o });

describe('checksums', () => {
  it('luhn and IBAN', () => {
    expect(luhn('4111111111111111')).toBe(true);
    expect(luhn('4111111111111112')).toBe(false);
    expect(ibanValid('GB82 WEST 1234 5698 7654 32')).toBe(true);
    expect(ibanValid('GB82 WEST 1234 5698 7654 33')).toBe(false);
  });
});

describe('redact', () => {
  const s =
    'Ada (ada@example.com, +44 20 7946 0958) paid with 4111 1111 1111 1111 from GB82 WEST 1234 5698 7654 32. ' +
    'SSN 078-05-1120, PAN ABCDE1234F, IP 192.168.1.20 and 2001:db8::1, site https://ada.dev/me. Order 4111 1111 1111 1112 on 2024-12-04.';
  it('replaces each kind with a label and counts them', () => {
    const r = redact(s, opts());
    expect(r.text).toBe(
      'Ada ([EMAIL], [PHONE]) paid with [CARD] from [IBAN]. SSN [ID], PAN [ID], IP [IP] and [IP], site [URL]. Order 4111 1111 1111 1112 on 2024-12-04.',
    );
    expect(r.counts).toEqual({ emails: 1, phones: 1, cards: 1, ibans: 1, ids: 2, ips: 2, urls: 1 });
  });
  it('only redacts the kinds that are switched on', () => {
    const r = redact(s, opts({ kinds: { ...Object.fromEntries(kinds.map((k) => [k, false])), emails: true } as Record<RedactKind, boolean> }));
    expect(r.text).toContain('[EMAIL]');
    expect(r.text).toContain('4111 1111 1111 1111');
  });
  it('custom terms, ignoring case, longest first, in any script', () => {
    const r = redact('Ada Lovelace met ada and राहुल शर्मा.', opts({ terms: 'Ada, Ada Lovelace\nराहुल शर्मा' }));
    expect(r.text).toBe('[REDACTED] met [REDACTED] and [REDACTED].');
  });
  it('a word inside an email hides the whole address', () => {
    expect(redact('ada@example.com', opts({ terms: 'ada' })).text).toBe('[EMAIL]');
  });
  it('block and star styles', () => {
    expect(redact('mail a@b.co now', opts({ style: 'blocks' })).text).toBe('mail ██████ now');
    expect(redact('mail a@b.co now', opts({ style: 'stars' })).text).toBe('mail ***** now');
  });
  it('phone numbers one per line are each redacted', () => {
    const r = redact('555 123 4567\n555 987 6543', opts({ style: 'label' }));
    expect(r.text).toBe('[PHONE]\n[PHONE]');
  });

  it('an IBAN followed by capital letters (a BIC) is still redacted', () => {
    expect(redact('Pay DE89 3704 0044 0532 0130 00 BIC COBADEFFXXX', opts()).text).toBe('Pay [IBAN] BIC COBADEFFXXX');
    expect(redact('NO93 8601 1117 947 and DE89370400440532013000', opts()).text).toBe('[IBAN] and [IBAN]');
  });

  it('a long run of name characters with no @ is fast', () => {
    const t = performance.now();
    redact('a'.repeat(200_000) + ' x', opts());
    expect(performance.now() - t).toBeLessThan(1000);
  });

  it('leaves text without personal data alone', () => {
    expect(redact('', opts())).toEqual({ text: '', counts: {} });
    expect(redact('Nothing to hide here, 12:30:45.', opts()).text).toBe('Nothing to hide here, 12:30:45.');
  });
});
