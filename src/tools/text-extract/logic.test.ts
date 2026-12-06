import { describe, expect, it } from 'vitest';
import { extract, finish } from './logic';

const text = `Write to ada@example.com or Bob.Smith+news@mail.example.co.uk (not @ada).
See https://example.com/a_(b)?q=1, and www.example.org/path. Also (https://x.dev/y).
Call +1 (555) 123-4567 or 020 7946 0958; order 42 costs 1,299.50 and −3 degrees on 2024-12-04.
#launch #SquishKit #1 and #नमस्ते, ping @grace_h and @bob.smith. Fake: a#b x@y`;

describe('extract', () => {
  it('emails', () => {
    expect(extract(text, 'emails')).toEqual(['ada@example.com', 'Bob.Smith+news@mail.example.co.uk']);
    expect(extract('δοκιμή@παράδειγμα.δοκιμή', 'emails')).toEqual(['δοκιμή@παράδειγμα.δοκιμή']);
  });
  it('links, without trailing punctuation but with balanced brackets', () => {
    expect(extract(text, 'urls')).toEqual(['https://example.com/a_(b)?q=1', 'www.example.org/path', 'https://x.dev/y']);
  });
  it('phone numbers with 7–15 digits', () => {
    expect(extract(text, 'phones')).toEqual(['+1 (555) 123-4567', '020 7946 0958']);
    expect(extract('on 04/12/2024 or 4.12.24, call 555.123.4567', 'phones')).toEqual(['555.123.4567']);
  });
  it('numbers as written, in any digits', () => {
    expect(extract('order 42 costs 1,299.50 and −3', 'numbers')).toEqual(['42', '1,299.50', '−3']);
    expect(extract('٣٤٥ और १२३', 'numbers')).toEqual(['٣٤٥', '१२३']);
  });
  it('hashtags and mentions, not emails or anchors', () => {
    expect(extract(text, 'hashtags')).toEqual(['#launch', '#SquishKit', '#नमस्ते']);
    expect(extract(text, 'mentions')).toEqual(['@ada', '@grace_h', '@bob.smith']);
  });
  it('finds nothing in empty text', () => {
    expect(extract('', 'emails')).toEqual([]);
  });
});

describe('finish', () => {
  it('removes duplicates ignoring case and sorts naturally', () => {
    expect(finish(['b@x.io', 'A@x.io', 'B@x.io', 'a10', 'a2'], { unique: true, sort: true })).toEqual(['A@x.io', 'a2', 'a10', 'b@x.io']);
    expect(finish(['x', 'x'], { unique: false, sort: false })).toEqual(['x', 'x']);
  });
});
