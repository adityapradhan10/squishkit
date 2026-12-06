import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', '.claude/hooks/**/*.test.ts'],
    environment: 'node',
    // `pnpm crap` reads coverage/coverage-final.json (scripts/guardrails/crap.ts).
    coverage: {
      provider: 'v8',
      reporter: ['json', 'text-summary'],
      include: ['src/**/*.{ts,tsx}', 'scripts/**/*.ts', '.claude/hooks/**/*.ts'],
      exclude: ['src/generated/**', '**/*.test.ts', '**/*.d.ts'],
    },
  },
});
