// CRAP score check: complexity² × (1 − coverage)³ + complexity, per function.
// Usage, from the repo root after `vitest run --coverage`:
//   node scripts/guardrails/crap.ts <dir>...                     check
//   node scripts/guardrails/crap.ts --write-baseline <dir>...    record today's failures
// Reads coverage/coverage-final.json (Istanbul format) and exits 1 when a function is over its
// threshold and not in the baseline, or when the baseline lists more than is still there (it may
// only shrink). Thresholds and their reasons are in docs/guardrails.md#crap-score.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'oxc-parser';

const THRESHOLD = { ts: 15, tsx: 30 };
const SKIP = /(\.test\.tsx?|\.spec\.tsx?|\.d\.ts|\.config\.[cm]?ts)$|\/(node_modules|dist|generated|fixtures)\//;
const BASELINE = 'scripts/guardrails/crap-baseline.json';
const FUNCTION_TYPES = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

/**
 * Branches counted as complexity. This mirrors ESLint's `complexity` rule (oxlint's port is the
 * lint guardrail), so a function gets the same number from both checks. Keep the two in step.
 */
const BRANCH_TYPES = new Set([
  'CatchClause',
  'ConditionalExpression',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'IfStatement',
  'WhileStatement',
  'DoWhileStatement',
  // Default values: `(a = 1)` in parameters and destructuring.
  'AssignmentPattern',
]);
const LOGICAL_OPERATORS = new Set(['&&', '||', '??', '&&=', '||=', '??=']);

/** An ESTree node as oxc-parser returns it: offsets are UTF-16, like JavaScript strings. */
type AstNode = { type: string; start: number; end: number; [key: string]: unknown };

export type Scored = {
  file: string;
  line: number;
  name: string;
  cc: number;
  cov: number;
  crap: number;
  threshold: number;
};

/** Istanbul's per-file coverage: statement locations and how often each ran. */
export type FileCoverage = {
  statementMap: Record<string, { start: { line: number; column: number } }>;
  s: Record<string, number>;
};

function isNode(value: unknown): value is AstNode {
  return typeof value === 'object' && value !== null && typeof (value as AstNode).type === 'string';
}

/** The direct child nodes of `node`, in source order. */
function children(node: AstNode): AstNode[] {
  return Object.entries(node)
    .filter(([key]) => key !== 'parent')
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter(isNode);
}

function isFunction(node: AstNode): boolean {
  return FUNCTION_TYPES.has(node.type) && isNode(node['body']);
}

/** Whether a node is one ESLint counts as a branch. */
function isBranch(node: AstNode): boolean {
  if (BRANCH_TYPES.has(node.type)) return true;
  // `case x:` counts; `default:` doesn't.
  if (node.type === 'SwitchCase') return node['test'] !== null;
  if (node.type === 'LogicalExpression' || node.type === 'AssignmentExpression') {
    return LOGICAL_OPERATORS.has(String(node['operator']));
  }
  // Optional chaining: `a?.b` and `a?.()`.
  return (node.type === 'MemberExpression' || node.type === 'CallExpression') && node['optional'] === true;
}

/** Cyclomatic complexity of one function, not counting functions nested inside it. */
export function complexity(fn: AstNode): number {
  let count = 1;
  const visit = (node: AstNode) => {
    if (node !== fn && isFunction(node)) return;
    if (isBranch(node)) count++;
    children(node).forEach(visit);
  };
  visit(fn);
  return count;
}

/** The name a function is known by: its own, or the variable, property or method holding it. */
function functionName(fn: AstNode, parent: AstNode | undefined): string {
  const own = fn['id'];
  if (isNode(own)) return String(own['name']);
  const holder = parent?.type === 'VariableDeclarator' ? parent['id'] : parent?.['key'];
  return isNode(holder) && typeof holder['name'] === 'string' ? holder['name'] : '(anonymous)';
}

/** Offsets where each line of `text` starts, so Istanbul's line/column pairs can be placed. */
function lineStarts(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}

/** The 1-based line holding `offset`. */
function lineOf(starts: number[], offset: number): number {
  return starts.findLastIndex((start) => start <= offset) + 1;
}

/**
 * The statements Istanbul measured for a file, as offsets into the source with whether each ran.
 * An Istanbul statement sits at a 1-based line and 0-based column.
 */
function measuredStatements(fileCoverage: FileCoverage | undefined, starts: number[]) {
  if (!fileCoverage) return [];
  return Object.entries(fileCoverage.statementMap).map(([id, loc]) => ({
    offset: (starts[loc.start.line - 1] ?? 0) + loc.start.column,
    ran: (fileCoverage.s[id] ?? 0) > 0,
  }));
}

/** The [start, end] ranges of the functions directly nested in `fn`. */
function nestedRanges(fn: AstNode): [number, number][] {
  const ranges: [number, number][] = [];
  const collect = (node: AstNode) => {
    if (isFunction(node)) ranges.push([node.start, node.end]);
    else children(node).forEach(collect);
  };
  children(fn).forEach(collect);
  return ranges;
}

/**
 * Scores every function in one source file. Coverage counts only the function's own statements:
 * a nested callback is scored on its own, so an uncalled handler can't drag its parent down.
 * A file missing from the coverage report counts as untested. A function with no statements of
 * its own, in a file that was measured, counts as fully covered.
 */
export function scoreFunctions(file: string, text: string, fileCoverage: FileCoverage | undefined): Scored[] {
  const { program } = parseSync(file, text);
  const starts = lineStarts(text);
  const statements = measuredStatements(fileCoverage, starts);
  const threshold = file.endsWith('.tsx') ? THRESHOLD.tsx : THRESHOLD.ts;
  const scored: Scored[] = [];

  const score = (fn: AstNode, parent: AstNode | undefined) => {
    const nested = nestedRanges(fn);
    const own = statements.filter(
      (s) => s.offset >= fn.start && s.offset <= fn.end && !nested.some(([from, to]) => s.offset >= from && s.offset <= to),
    );
    const ran = own.filter((s) => s.ran).length;
    const cov = !fileCoverage ? 0 : own.length === 0 ? 1 : ran / own.length;
    const cc = complexity(fn);
    const name = functionName(fn, parent);
    const crap = cc ** 2 * (1 - cov) ** 3 + cc;
    scored.push({ file, line: lineOf(starts, fn.start), name, cc, cov, crap, threshold });
  };
  const visit = (node: AstNode, parent: AstNode | undefined) => {
    if (isFunction(node)) score(node, parent);
    for (const child of children(node)) visit(child, node);
  };
  visit(program as unknown as AstNode, undefined);
  return scored;
}

/** The scored functions whose CRAP score is above their threshold. */
export function overThreshold(scored: Scored[]): Scored[] {
  return scored.filter((f) => f.crap > f.threshold);
}

/**
 * Today's known failures: for each `file#function`, the CRAP scores allowed, highest first. Keyed by
 * name, not line, so moving code doesn't break it. Same-named functions (anonymous callbacks) share
 * a key and are matched highest to highest.
 */
export type Baseline = Record<string, number[]>;

const keyOf = (f: Scored, root: string) => `${relative(root, f.file)}#${f.name}`;
const round = (n: number) => Math.round(n * 10) / 10;

function grouped(failures: Scored[], root: string): Map<string, Scored[]> {
  const groups = new Map<string, Scored[]>();
  for (const f of failures) groups.set(keyOf(f, root), [...(groups.get(keyOf(f, root)) ?? []), f]);
  for (const list of groups.values()) list.sort((a, b) => b.crap - a.crap);
  return groups;
}

/** The baseline that records exactly `failures`. */
export function toBaseline(failures: Scored[], root: string): Baseline {
  const entries = [...grouped(failures, root)].map(([key, list]) => [key, list.map((f) => round(f.crap))]);
  return Object.fromEntries(entries.sort(([a], [b]) => String(a).localeCompare(String(b))));
}

/**
 * Compares failures with the baseline. `worse`: failures it doesn't allow (new, or a higher score).
 * `stale`: keys it allows more for than is still there, so it can shrink.
 */
export function compareToBaseline(failures: Scored[], baseline: Baseline, root: string) {
  const groups = grouped(failures, root);
  const worse = [...groups].flatMap(([key, list]) => {
    const allowed = baseline[key] ?? [];
    return list.filter((f, i) => i >= allowed.length || round(f.crap) > (allowed[i] ?? 0));
  });
  const stale = Object.entries(baseline)
    .filter(([key, allowed]) => {
      const now = (groups.get(key) ?? []).map((f) => round(f.crap));
      return allowed.length > now.length || allowed.some((score, i) => (now[i] ?? 0) < score);
    })
    .map(([key]) => key);
  return { worse, stale };
}

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !SKIP.test(file));
}

function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback;
}

function main(): void {
  const root = process.cwd();
  const args = process.argv.slice(2);
  const write = args.includes('--write-baseline');
  const coverage = readJson<Record<string, FileCoverage>>(join(root, 'coverage/coverage-final.json'), {});
  const scored = args
    .filter((arg) => !arg.startsWith('--'))
    .flatMap((dir) => sourceFiles(resolve(root, dir)))
    .flatMap((file) => scoreFunctions(file, readFileSync(file, 'utf8'), coverage[file]));
  const failures = overThreshold(scored);
  if (write) {
    writeFileSync(join(root, BASELINE), `${JSON.stringify(toBaseline(failures, root), null, 2)}\n`);
    console.log(`CRAP: ${failures.length} functions over threshold recorded in ${BASELINE}.`);
    return;
  }
  const { worse, stale } = compareToBaseline(failures, readJson<Baseline>(join(root, BASELINE), {}), root);
  for (const f of worse) {
    console.error(
      `${relative(root, f.file)}:${f.line}  ${f.name}: CRAP ${f.crap.toFixed(1)} > ${f.threshold} (complexity ${f.cc}, ${Math.round(f.cov * 100)}% covered)`,
    );
  }
  if (stale.length > 0) {
    console.error(`These improved, so the baseline can shrink: ${stale.join(', ')}.`);
    console.error('Record it with `pnpm crap:baseline` and commit scripts/guardrails/crap-baseline.json.');
  }
  console.log(`CRAP: ${scored.length} functions checked, ${failures.length} over threshold, ${worse.length} not in the baseline.`);
  process.exit(Number(worse.length > 0 || stale.length > 0));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
