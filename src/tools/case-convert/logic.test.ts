import { describe, expect, it } from 'vitest';
import { convertCase, splitWords } from './logic';

describe('splitWords', () => {
  it('splits on separators and case changes, keeping acronyms together', () => {
    expect(splitWords('XMLHttpRequest')).toEqual(['XML', 'Http', 'Request']);
    expect(splitWords('user_id-value.name')).toEqual(['user', 'id', 'value', 'name']);
    expect(splitWords('utf8Decode')).toEqual(['utf8', 'Decode']);
    expect(splitWords("don't stop")).toEqual(['dont', 'stop']);
    expect(splitWords('  ')).toEqual([]);
  });
});

describe('convertCase', () => {
  const s = 'hello wonderful World of PDF tools';
  it('code styles', () => {
    expect(convertCase(s, 'camel')).toBe('helloWonderfulWorldOfPdfTools');
    expect(convertCase(s, 'pascal')).toBe('HelloWonderfulWorldOfPdfTools');
    expect(convertCase(s, 'snake')).toBe('hello_wonderful_world_of_pdf_tools');
    expect(convertCase(s, 'kebab')).toBe('hello-wonderful-world-of-pdf-tools');
    expect(convertCase(s, 'constant')).toBe('HELLO_WONDERFUL_WORLD_OF_PDF_TOOLS');
    expect(convertCase(s, 'dot')).toBe('hello.wonderful.world.of.pdf.tools');
  });
  it('converts each line on its own', () => {
    expect(convertCase('first name\nlastName\n', 'snake')).toBe('first_name\nlast_name\n');
  });
  it('title case keeps inner capitals unless everything is in capitals', () => {
    expect(convertCase('meet McDonald at NASA', 'title')).toBe('Meet McDonald At NASA');
    expect(convertCase(s, 'title')).toBe('Hello Wonderful World Of PDF Tools');
    expect(convertCase('HELLO WORLD', 'title')).toBe('Hello World');
    expect(convertCase("it's a dog's life", 'title')).toBe("It's A Dog's Life");
  });
  it('sentence case', () => {
    expect(convertCase('HELLO THERE. how ARE you? "fine"', 'sentence')).toBe('Hello there. How are you? "Fine"');
    expect(convertCase('one.\n\ntwo', 'sentence')).toBe('One.\n\nTwo');
    expect(convertCase('version 2.0 is out', 'sentence')).toBe('Version 2.0 is out');
  });
  it('upper, lower, swap, with non-ASCII letters', () => {
    expect(convertCase('straße', 'upper')).toBe('STRASSE');
    expect(convertCase('ÉCOLE', 'lower')).toBe('école');
    expect(convertCase('Hello ÑANDÚ', 'swap')).toBe('hELLO ñandú');
    expect(convertCase('el niño', 'title', 'es')).toBe('El Niño');
  });
  it('leaves scripts without case alone', () => {
    for (const style of ['upper', 'title', 'sentence', 'swap'] as const) {
      expect(convertCase('नमस्ते दुनिया', style)).toBe('नमस्ते दुनिया');
      expect(convertCase('مرحبا بالعالم', style)).toBe('مرحبا بالعالم');
      expect(convertCase('你好世界', style)).toBe('你好世界');
    }
    expect(convertCase('नमस्ते दुनिया', 'snake')).toBe('नमस्ते_दुनिया');
  });
  it('handles empty input', () => {
    expect(convertCase('', 'camel')).toBe('');
    expect(convertCase('', 'title')).toBe('');
  });
});
