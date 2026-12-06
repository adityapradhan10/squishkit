/**
 * The page list being edited. Pure: every edit returns a new list.
 */
import type { PlanPage, QuarterTurn } from '../../lib/pdf/ops';

export type Entry =
  | { readonly key: string; readonly kind: 'page'; readonly source: number; readonly rotate: QuarterTurn }
  | { readonly key: string; readonly kind: 'blank' };

export const initial = (pages: number): Entry[] => Array.from({ length: pages }, (_, i) => ({ key: `p${i}`, kind: 'page', source: i, rotate: 0 }));

export function move(list: readonly Entry[], index: number, by: number): Entry[] {
  const to = index + by;
  if (to < 0 || to >= list.length || index < 0 || index >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(to, 0, item!);
  return next;
}

const turn = (r: QuarterTurn, by: 90 | -90): QuarterTurn => (((r + by + 360) % 360) as QuarterTurn);

export function rotate(list: readonly Entry[], index: number, by: 90 | -90): Entry[] {
  return list.map((e, i) => (i === index && e.kind === 'page' ? { ...e, rotate: turn(e.rotate, by) } : e));
}

export const rotateAll = (list: readonly Entry[], by: 90 | -90): Entry[] => list.map((e) => (e.kind === 'page' ? { ...e, rotate: turn(e.rotate, by) } : e));

export const remove = (list: readonly Entry[], index: number): Entry[] => list.filter((_, i) => i !== index);

/** A blank page after `index` (-1: at the start). `key` must be unique. */
export function insertBlank(list: readonly Entry[], index: number, key: string): Entry[] {
  const next = [...list];
  next.splice(index + 1, 0, { key, kind: 'blank' });
  return next;
}

export const reverse = (list: readonly Entry[]): Entry[] => [...list].reverse();

export const toPlan = (list: readonly Entry[]): PlanPage[] => list.map((e) => (e.kind === 'page' ? { source: e.source, rotate: e.rotate } : { source: null, rotate: 0 }));

/** Whether the list differs from the untouched document. */
export const changed = (list: readonly Entry[], pages: number) =>
  list.length !== pages || list.some((e, i) => e.kind !== 'page' || e.source !== i || e.rotate !== 0);

export const hasPages = (list: readonly Entry[]) => list.some((e) => e.kind === 'page');

/** "report.pdf" → "report-organized.pdf". */
export const organizedName = (name: string) => `${name.replace(/\.pdf$/i, '') || 'document'}-organized.pdf`;
