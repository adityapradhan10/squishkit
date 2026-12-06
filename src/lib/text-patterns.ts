/**
 * Patterns for things people look for in text (emails, links, phone numbers…), shared by the
 * extract and redact tools. Deliberately simple and documented: they find what people usually
 * mean, not every string an RFC would allow. Every pattern is global; use with matchAll.
 */
// Starts only where a run of name characters starts, so a long run without an @ is scanned once,
// not once per character (which made a 200 KB paste freeze the page).
export const EMAIL = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu;
export const URL_LIKE = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/giu;
// Spaces and tabs only (not line breaks), so numbers one per line are separate numbers.
export const PHONE_LIKE = /(?<![\w+])(?:\+\d{1,3}[ \t.-]?)?(?:\(\d{1,4}\)[ \t.-]?)?\d[\d \t.-]{5,}\d(?![\w])/g;
export const NUMBER = /(?<![\p{L}\p{Nd}.,])[-−+]?\p{Nd}+(?:[.,٫٬]\p{Nd}+)*(?![\p{Nd}])/gu;
export const HASHTAG = /(?<![\p{L}\p{N}_&/])#[\p{L}\p{M}\p{N}_]*[\p{L}\p{M}_][\p{L}\p{M}\p{N}_]*/gu;
export const MENTION = /(?<![\p{L}\p{N}_.@/])@[\p{L}\p{N}_](?:[\p{L}\p{N}_.]*[\p{L}\p{N}_])?(?![\p{L}\p{N}_]*@)/gu;
export const CARD_LIKE = /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g;
// Written in groups of four (or not spaced at all), so a following word like "BIC" isn't taken in.
export const IBAN_LIKE = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?\b/g;
export const IPV4 = /(?<![\d.])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\d.])/g;
export const IPV6 = /(?<![\w:])(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}(?![\w:])|(?<![\w:])(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{0,4}::(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{0,4}(?![\w:])/gi;
/** US SSN, UK National Insurance, India PAN and Aadhaar (format only). */
export const ID_NUMBER = /\b\d{3}-\d{2}-\d{4}\b|\b[A-CEGHJ-PR-TW-Z]{2} ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b|\b[A-Z]{5}\d{4}[A-Z]\b|(?<!\d ?)\d{4} ?\d{4} ?\d{4}(?! ?\d)/g;

/** Drops sentence punctuation stuck to the end of a link, keeping balanced brackets. */
export function trimUrl(url: string): string {
  let u = url;
  for (;;) {
    const last = u.at(-1) ?? '';
    if (/[.,;:!?'"]/.test(last)) u = u.slice(0, -1);
    else if (last === ')' && (u.match(/\(/g)?.length ?? 0) < (u.match(/\)/g)?.length ?? 0)) u = u.slice(0, -1);
    else if (last === ']' && (u.match(/\[/g)?.length ?? 0) < (u.match(/]/g)?.length ?? 0)) u = u.slice(0, -1);
    else return u;
  }
}

/** 7–15 digits, and not a date like 2024-12-04, 04/12/2024 or 4.12.24. */
export function isPhone(candidate: string): boolean {
  const digits = candidate.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15 && !/^\d{4}-\d\d-\d\d$|^\d\d?([./-])\d\d?\1\d{2,4}$/.test(candidate.trim());
}

/** Luhn checksum, used by payment card numbers. */
export function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return digits.length > 0 && sum % 10 === 0;
}

/** ISO 13616 mod-97 check. */
export function ibanValid(iban: string): boolean {
  const s = iban.replace(/ /g, '');
  const moved = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return s.length >= 15 && rem === 1;
}
