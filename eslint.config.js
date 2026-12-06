import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/** Project rules that need more than a selector. */
const local = {
  rules: {
    'no-third-party-dynamic-import': {
      meta: {
        type: 'problem',
        messages: {
          only: 'Load third-party code with import() only inside the tool that needs it, or in src/lib/image or src/lib/pdf (worker-side, loaded on demand).',
        },
      },
      create(context) {
        return {
          ImportExpression(node) {
            const v = node.source.type === 'Literal' ? node.source.value : null;
            if (typeof v === 'string' && !/^[./]/.test(v)) context.report({ node, messageId: 'only' });
          },
        };
      },
    },
  },
};

const ownToolOnly = 'Never import one tool from another; move shared code to src/lib/.';

export default tseslint.config(
  { ignores: ['dist/', '.astro/', 'src/generated/', 'coverage/', 'playwright-report/', 'test-results/', 'public/'] },
  // No `eslint-disable` comments: an exception is a change to this file, which a person reviews.
  // Existing violations are recorded in eslint-suppressions.json and may only shrink
  // (docs/guardrails.md).
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  ...tseslint.configs.strict,
  ...astro.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/\\b(margin|padding|border)-(left|right)\\b|\\b(left|right):|text-align:\\s*(left|right)/]",
          message: 'Use logical properties (margin-inline-start, inset-inline-end, text-align: start…), not left/right.',
        },
      ],
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-hooks/exhaustive-deps': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='className'] Literal[value=/(^|\\s)(ml|mr|pl|pr|left|right|text-left|text-right|rounded-l|rounded-r|border-l|border-r)(-|\\s|$)/]",
          message: 'Use logical Tailwind utilities (ms-, me-, ps-, pe-, start-, end-, text-start…).',
        },
      ],
    },
  },
  // Size caps: small functions are easy to test and to review. Message catalogs, tests and e2e
  // flows are long by nature.
  {
    files: ['**/*.{ts,tsx,js,astro}'],
    ignores: ['**/*.test.ts', '**/*.spec.ts', 'e2e/**', '**/i18n/**'],
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 3],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
    },
  },
  // Conventions from CLAUDE.md that a reviewer shouldn't have to catch.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/tools/**', 'src/lib/image/**', 'src/lib/pdf/**', '**/*.test.ts', '**/*.spec.ts'],
    plugins: { local },
    rules: { 'local/no-third-party-dynamic-import': 'error' },
  },
  {
    files: ['src/**/*.{ts,tsx,astro}'],
    ignores: ['src/tools/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '(^|/)tools/', message: 'Shared code must not depend on a tool. ' + ownToolOnly }] }] },
  },
  {
    files: ['src/tools/*/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '^\\.\\./[^.]|(^|/)tools/', message: ownToolOnly }] }] },
  },
  {
    files: ['src/tools/*/*/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [{ regex: '^\\.\\./\\.\\./[^.]|(^|/)tools/', message: ownToolOnly }] }] },
  },
);
