import { expect, it } from 'vitest';
import { formatXml } from './logic';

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
