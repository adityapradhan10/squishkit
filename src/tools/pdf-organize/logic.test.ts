import { describe, expect, it } from 'vitest';
import { changed, hasPages, initial, insertBlank, move, organizedName, remove, reverse, rotate, rotateAll, toPlan } from './logic';

const sources = (l: ReturnType<typeof initial>) => l.map((e) => (e.kind === 'page' ? e.source : 'b'));

describe('page list edits', () => {
  it('moves within bounds only', () => {
    const l = initial(3);
    expect(sources(move(l, 0, 1))).toEqual([1, 0, 2]);
    expect(sources(move(l, 2, -2))).toEqual([2, 0, 1]);
    expect(sources(move(l, 0, -1))).toEqual([0, 1, 2]);
    expect(sources(move(l, 2, 1))).toEqual([0, 1, 2]);
  });
  it('rotates by quarter turns, wrapping both ways; blanks are not turned', () => {
    let l = insertBlank(initial(2), 0, 'b1');
    l = rotate(l, 0, -90);
    l = rotate(l, 1, 90);
    expect(toPlan(l)).toEqual([
      { source: 0, rotate: 270 },
      { source: null, rotate: 0 },
      { source: 1, rotate: 0 },
    ]);
    expect(toPlan(rotateAll(rotateAll(l, 90), 90)).map((p) => p.rotate)).toEqual([90, 0, 180]);
  });
  it('removes, inserts at the start, reverses', () => {
    const l = insertBlank(remove(initial(3), 1), -1, 'b0');
    expect(sources(l)).toEqual(['b', 0, 2]);
    expect(sources(reverse(l))).toEqual([2, 0, 'b']);
  });
  it('knows when something changed and when pages remain', () => {
    expect(changed(initial(3), 3)).toBe(false);
    expect(changed(move(initial(3), 0, 1), 3)).toBe(true);
    expect(changed(rotate(initial(1), 0, 90), 1)).toBe(true);
    expect(hasPages(insertBlank([], -1, 'b'))).toBe(false);
    expect(organizedName('Scan.PDF')).toBe('Scan-organized.pdf');
  });
});
