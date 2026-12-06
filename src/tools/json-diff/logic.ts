/**
 * Semantic JSON diff: key order and formatting don't matter, numbers compare by value (1.0 = 1,
 * big integers exactly), lists are aligned with a longest-common-subsequence so one inserted item
 * doesn't mark everything after it as changed, or matched by an id field. Also writes an RFC 6902
 * JSON Patch that turns the original into the changed document.
 */
import { tooDeepAt } from '../../lib/json-depth';
import { parseTree, type Node, type ParseError } from 'jsonc-parser';

/** A JSON value that keeps each number's exact text and each object's key order. */
export type J = null | boolean | string | Num | J[] | Obj;
export class Num {
  constructor(readonly raw: string) {}
}
export class Obj {
  constructor(readonly map: Map<string, J>) {}
}

function fromNode(node: Node, text: string): J {
  switch (node.type) {
    case 'object': {
      const map = new Map<string, J>();
      for (const p of node.children ?? []) {
        const [k, v] = p.children ?? [];
        if (k && v) map.set(k.value as string, fromNode(v, text));
      }
      return new Obj(map);
    }
    case 'array':
      return (node.children ?? []).map((c) => fromNode(c, text));
    case 'number':
      return new Num(text.slice(node.offset, node.offset + node.length));
    case 'string':
      return node.value as string;
    case 'boolean':
      return node.value as boolean;
    default:
      return null;
  }
}

export type Parsed = { ok: true; value: J } | { ok: false; line: number; column: number } | { ok: 'empty' };

export function parseJson(text: string): Parsed {
  if (!text.trim()) return { ok: 'empty' };
  const errors: ParseError[] = [];
  const deep = tooDeepAt(text);
  const tree = deep >= 0 ? undefined : parseTree(text, errors, { disallowComments: true, allowTrailingComma: false, allowEmptyContent: false });
  if (errors[0] || !tree) {
    const offset = deep >= 0 ? deep : (errors[0]?.offset ?? 0);
    const before = text.slice(0, offset);
    return { ok: false, line: before.split('\n').length, column: offset - before.lastIndexOf('\n') };
  }
  return { ok: true, value: fromNode(tree, text) };
}

/** Integers compare exactly as BigInt; other numbers as doubles (so 1.0 = 1 and 1e2 = 100). */
function numberKey(raw: string): string {
  if (/^-?\d+$/.test(raw)) return BigInt(raw).toString();
  const n = Number(raw);
  return String(n === 0 ? 0 : n);
}

/** A canonical string: equal JSON values (any key order) give equal keys. */
export function canonical(v: J): string {
  if (v === null || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (v instanceof Num) return numberKey(v.raw);
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  return `{${[...v.map.keys()]
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(v.map.get(k)!)}`)
    .join(',')}}`;
}

/** JSON text; numbers are written exactly as they appeared. */
export function stringify(v: J, indent = 0, depth = 0): string {
  if (v === null || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (v instanceof Num) return v.raw;
  const nl = indent ? `\n${' '.repeat(indent * (depth + 1))}` : '';
  const end = indent ? `\n${' '.repeat(indent * depth)}` : '';
  const sep = indent ? ': ' : ':';
  if (Array.isArray(v)) return v.length ? `[${v.map((x) => nl + stringify(x, indent, depth + 1)).join(',')}${end}]` : '[]';
  if (!v.map.size) return '{}';
  return `{${[...v.map].map(([k, x]) => `${nl}${JSON.stringify(k)}${sep}${stringify(x, indent, depth + 1)}`).join(',')}${end}}`;
}

export type Segment = string | number | { readonly key: string; readonly value: string };
export interface Change {
  readonly kind: 'added' | 'removed' | 'changed';
  readonly path: readonly Segment[];
  readonly before?: J;
  readonly after?: J;
}
export interface PatchOp {
  readonly op: 'add' | 'remove' | 'replace';
  readonly path: string;
  readonly value?: J;
}

export interface DiffOptions {
  /** Match list items that are objects by this field (e.g. "id") instead of by position. */
  readonly matchKey: string;
}

/** Above this many cells the list alignment falls back to matching by position. */
const MAX_LCS = 4_000_000;

const pointer = (segs: readonly (string | number)[]) => segs.map((s) => `/${String(s).replaceAll('~', '~0').replaceAll('/', '~1')}`).join('');

function kindOf(v: J): string {
  if (v === null) return 'null';
  if (v instanceof Num) return 'number';
  if (v instanceof Obj) return 'object';
  return Array.isArray(v) ? 'array' : typeof v;
}

export interface DiffResult {
  readonly changes: Change[];
  /** null when the patch can't be expressed (list items matched by key). */
  readonly patch: PatchOp[] | null;
}

export function diff(a: J, b: J, o: DiffOptions): DiffResult {
  const changes: Change[] = [];
  const patch: PatchOp[] = [];
  let patchable = true;

  // `path` is for people (list positions as in the document they belong to); `ptr` tracks the
  // position in the document as the patch rewrites it.
  const walk = (x: J, y: J, path: Segment[], ptr: (string | number)[]) => {
    if (canonical(x) === canonical(y)) return;
    const kx = kindOf(x);
    if (kx !== kindOf(y) || (kx !== 'object' && kx !== 'array')) {
      changes.push({ kind: 'changed', path, before: x, after: y });
      patch.push({ op: 'replace', path: pointer(ptr), value: y });
      return;
    }
    if (x instanceof Obj && y instanceof Obj) {
      for (const [k, v] of x.map) {
        if (!y.map.has(k)) {
          changes.push({ kind: 'removed', path: [...path, k], before: v });
          patch.push({ op: 'remove', path: pointer([...ptr, k]) });
        } else walk(v, y.map.get(k)!, [...path, k], [...ptr, k]);
      }
      for (const [k, v] of y.map)
        if (!x.map.has(k)) {
          changes.push({ kind: 'added', path: [...path, k], after: v });
          patch.push({ op: 'add', path: pointer([...ptr, k]), value: v });
        }
      return;
    }
    if (Array.isArray(x) && Array.isArray(y)) {
      if (o.matchKey && byKey(x, y, path)) return;
      lists(x, y, path, ptr);
    }
  };

  const idOf = (v: J): string | null => {
    if (!(v instanceof Obj)) return null;
    const id = v.map.get(o.matchKey);
    return id === undefined || id instanceof Obj || Array.isArray(id) ? null : canonical(id);
  };

  /** Matches objects by their id field; false (fall back to position) unless every item has a unique id. */
  const byKey = (x: J[], y: J[], path: Segment[]): boolean => {
    const ix = x.map(idOf);
    const iy = y.map(idOf);
    if (ix.some((k) => k === null) || iy.some((k) => k === null)) return false;
    if (new Set(ix).size !== ix.length || new Set(iy).size !== iy.length) return false;
    patchable = false;
    const label = (v: J) => stringify((v as Obj).map.get(o.matchKey)!);
    const inY = new Map(iy.map((k, j) => [k!, j]));
    const inX = new Set(ix);
    x.forEach((v, i) => {
      const j = inY.get(ix[i]!);
      const seg = { key: o.matchKey, value: label(v) };
      if (j === undefined) changes.push({ kind: 'removed', path: [...path, seg], before: v });
      else walk(v, y[j]!, [...path, seg], []);
    });
    y.forEach((v, j) => {
      if (!inX.has(iy[j]!)) changes.push({ kind: 'added', path: [...path, { key: o.matchKey, value: label(v) }], after: v });
    });
    return true;
  };

  const lists = (x: J[], y: J[], path: Segment[], ptr: (string | number)[]) => {
    const hx = x.map(canonical);
    const hy = y.map(canonical);
    // Trim the common start and end, then align the middle with an LCS.
    let start = 0;
    while (start < x.length && start < y.length && hx[start] === hy[start]) start++;
    let endX = x.length;
    let endY = y.length;
    while (endX > start && endY > start && hx[endX - 1] === hy[endY - 1]) {
      endX--;
      endY--;
    }
    const n = endX - start;
    const m = endY - start;
    const steps: ('=' | '-' | '+')[] = [];
    if (n * m <= MAX_LCS && n && m) {
      const w = m + 1;
      const t = new Uint32Array((n + 1) * w);
      for (let i = n - 1; i >= 0; i--)
        for (let j = m - 1; j >= 0; j--) t[i * w + j] = hx[start + i] === hy[start + j] ? t[(i + 1) * w + j + 1]! + 1 : Math.max(t[(i + 1) * w + j]!, t[i * w + j + 1]!);
      let i = 0;
      let j = 0;
      while (i < n && j < m) {
        if (hx[start + i] === hy[start + j]) {
          steps.push('=');
          i++;
          j++;
        } else if (t[(i + 1) * w + j]! >= t[i * w + j + 1]!) {
          steps.push('-');
          i++;
        } else {
          steps.push('+');
          j++;
        }
      }
      while (i++ < n) steps.push('-');
      while (j++ < m) steps.push('+');
    } else {
      // Too big to align (or one side empty): pair by position.
      for (let k = 0; k < Math.max(n, m); k++) {
        if (k < n) steps.push('-');
        if (k < m) steps.push('+');
      }
    }
    let ix = start;
    let iy = start;
    let cur = start;
    let k = 0;
    while (k < steps.length) {
      if (steps[k] === '=') {
        ix++;
        iy++;
        cur++;
        k++;
        continue;
      }
      // A run of removals and additions: pair them up as changes, the rest are real removals/additions.
      const dels: number[] = [];
      const adds: number[] = [];
      for (; k < steps.length && steps[k] !== '='; k++) {
        if (steps[k] === '-') dels.push(ix++);
        else adds.push(iy++);
      }
      for (const step of alignHunk(dels.map((d) => x[d]!), adds.map((a) => y[a]!))) {
        if (step.del !== undefined && step.add !== undefined) walk(x[dels[step.del]!]!, y[adds[step.add]!]!, [...path, adds[step.add]!], [...ptr, cur++]);
        else if (step.del !== undefined) {
          const d = dels[step.del]!;
          changes.push({ kind: 'removed', path: [...path, d], before: x[d]! });
          patch.push({ op: 'remove', path: pointer([...ptr, cur]) });
        } else {
          const a = adds[step.add!]!;
          changes.push({ kind: 'added', path: [...path, a], after: y[a]! });
          patch.push({ op: 'add', path: pointer([...ptr, cur++]), value: y[a]! });
        }
      }
    }
  };

  walk(a, b, [], []);
  return { changes, patch: patchable ? patch : null };
}

/** How alike two values are, 0–1: the share of equal fields or items; a little for the same kind. */
function similarity(x: J, y: J): number {
  if (x instanceof Obj && y instanceof Obj) {
    let same = 0;
    for (const [k, v] of x.map) if (y.map.has(k) && canonical(v) === canonical(y.map.get(k)!)) same++;
    return 0.05 + same / Math.max(x.map.size, y.map.size, 1);
  }
  if (Array.isArray(x) && Array.isArray(y)) {
    const ys = new Set(y.map(canonical));
    return 0.05 + x.filter((v) => ys.has(canonical(v))).length / Math.max(x.length, y.length, 1);
  }
  return kindOf(x) === kindOf(y) ? 0.05 : 0.01;
}

const MAX_HUNK = 40_000;

/**
 * Within a run of removed and added list items, decides which removed item became which added one
 * (keeping their order, so the patch stays valid), preferring the most alike pairs.
 */
function alignHunk(dels: readonly J[], adds: readonly J[]): { del?: number; add?: number }[] {
  const n = dels.length;
  const m = adds.length;
  const out: { del?: number; add?: number }[] = [];
  if (n * m > MAX_HUNK) {
    for (let k = 0; k < Math.max(n, m); k++) out.push({ ...(k < n && { del: k }), ...(k < m && { add: k }) });
    return out;
  }
  const w = m + 1;
  const f = new Float64Array((n + 1) * w);
  const s = (i: number, j: number) => similarity(dels[i]!, adds[j]!);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) f[i * w + j] = Math.max(f[(i + 1) * w + j]!, f[i * w + j + 1]!, f[(i + 1) * w + j + 1]! + s(i, j));
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const here = f[i * w + j]!;
    if (here === f[(i + 1) * w + j + 1]! + s(i, j)) out.push({ del: i++, add: j++ });
    else if (here === f[(i + 1) * w + j]!) out.push({ del: i++ });
    else out.push({ add: j++ });
  }
  while (i < n) out.push({ del: i++ });
  while (j < m) out.push({ add: j++ });
  return out;
}

/** "$.users[2].name", "$.users[id=7]", "$['first name']". */
export function formatPath(path: readonly Segment[]): string {
  let s = '$';
  for (const seg of path) {
    if (typeof seg === 'number') s += `[${seg}]`;
    else if (typeof seg === 'object') s += `[${seg.key}=${seg.value}]`;
    else s += /^[\p{L}_$][\p{L}\p{M}\p{N}_$]*$/u.test(seg) ? `.${seg}` : `[${JSON.stringify(seg)}]`;
  }
  return s;
}

/** RFC 6902 JSON Patch text. */
export function patchText(ops: readonly PatchOp[]): string {
  const lines = ops.map((op) => `  {"op": ${JSON.stringify(op.op)}, "path": ${JSON.stringify(op.path)}${op.value !== undefined ? `, "value": ${stringify(op.value)}` : ''}}`);
  return lines.length ? `[\n${lines.join(',\n')}\n]\n` : '[]\n';
}

/** Plain-text report, one change per line. */
export function report(changes: readonly Change[]): string {
  const sign = { added: '+', removed: '-', changed: '~' } as const;
  return `${changes
    .map((c) => {
      const p = formatPath(c.path);
      if (c.kind === 'added') return `${sign.added} ${p}: ${stringify(c.after!)}`;
      if (c.kind === 'removed') return `${sign.removed} ${p}: ${stringify(c.before!)}`;
      return `${sign.changed} ${p}: ${stringify(c.before!)} → ${stringify(c.after!)}`;
    })
    .join('\n')}\n`;
}
