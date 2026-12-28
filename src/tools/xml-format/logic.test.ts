import { expect, it } from 'vitest';
import { decodeXml, formatXml, hasDoctype } from './logic';

it('indents markup without reserialising attributes, comments or processing instructions', () => {
  const source = '<?xml version="1.0"?><x:a xmlns:x="urn:x"><!-- ok --><?go ok?><b a=">"/><c>&amp;</c></x:a>';
  const printed = '<?xml version="1.0"?>\n<x:a xmlns:x="urn:x">\n  <!-- ok -->\n  <?go ok?>\n  <b a=">"/>\n  <c>&amp;</c>\n</x:a>';
  expect(formatXml(source)).toBe(printed);
  expect(formatXml(printed)).toBe(printed);
});

it.each([
  '<p>أهلا <b>世界</b>!</p>',
  '<a><![CDATA[<b/>]]><c/></a>',
  '<a xml:space="preserve"> <b>  <i/> </b> </a>',
  '<a>  </a>',
  '<a>\u00a0<b/></a>',
  '<a><b><i/><u/></b> tail</a>',
])('keeps text intact in %s', (content) => {
  expect(formatXml('<root>' + content + '</root>')).toBe('<root>\n  ' + content + '\n</root>');
});

it('bounds indentation and handles many siblings', () => {
  expect(formatXml('<a>'.repeat(70) + '</a>'.repeat(70))).toBeUndefined();
  expect(formatXml('<r>' + '<b/>'.repeat(10000) + '</r>')?.split('\n')).toHaveLength(10002);
});

it('distinguishes declarations from text', () => {
  const literal = '<!-- <!DOCTYPE x> --><?note <!DOCTYPE x>?><x><![CDATA[<!DOCTYPE x>]]></x>';
  expect(hasDoctype(literal)).toBe(false);
  expect(hasDoctype('<!--ok--><!DOCTYPE x><x/>')).toBe(true);
  expect(hasDoctype('<x/>')).toBe(false);
});

it('decodes XML bytes strictly and labels UTF-8 output', () => {
  const xml = "<?xml version='1.0' encoding='ISO-8859-1'?><a>café</a>";
  expect(decodeXml(Buffer.from(xml, 'latin1'))).toBe(xml);
  expect(formatXml(xml)).toBe("<?xml version='1.0' encoding='UTF-8'?>\n<a>café</a>");
  const text = '<a>東京</a>';
  expect(decodeXml(Buffer.from(text))).toBe(text);
  for (const mark of ['', '\uFEFF']) {
    expect(decodeXml(Buffer.from(mark + text, 'utf16le'))).toBe(text);
    expect(decodeXml(Buffer.from(mark + text, 'utf16le').swap16())).toBe(text);
  }
  expect(decodeXml(new Uint8Array())).toBe('');
  expect(() => decodeXml(Uint8Array.of(0xff))).toThrow();
  expect(() => decodeXml(Buffer.from(xml.replace('ISO-8859-1', 'unknown')))).toThrow();
});
