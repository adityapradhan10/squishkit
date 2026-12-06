// PostToolUse (Edit|Write): lint the edited source file with ESLint and hand any problems
// straight back to the agent, so it fixes them before moving on.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

type HookInput = { tool_input?: { file_path?: unknown } };
type ExecError = { stdout?: unknown; stderr?: unknown };

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const { tool_input: input } = JSON.parse(readFileSync(0, 'utf8')) as HookInput;
const file = resolve(root, String(input?.file_path ?? ''));
const inRepo = !relative(root, file).startsWith('..');
const ignored = /\/(node_modules|dist|generated)\//;

if (inRepo && /\.([cm]?[jt]sx?|astro)$/.test(file) && !ignored.test(file) && existsSync(file)) {
  try {
    execFileSync('pnpm', ['exec', 'eslint', '--max-warnings', '0', '--pass-on-unpruned-suppressions', file], {
      cwd: root,
      stdio: 'pipe',
    });
  } catch (error) {
    const { stdout, stderr } = error as ExecError;
    console.log(
      JSON.stringify({
        decision: 'block',
        reason: `ESLint found problems in ${file}. Fix them (docs/guardrails.md):\n${String(stdout ?? '')}${String(stderr ?? '')}`,
      }),
    );
  }
}
