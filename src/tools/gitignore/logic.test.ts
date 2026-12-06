import { describe, expect, it } from 'vitest';
import { catalog, source } from './catalog';
import { combine, search } from './logic';
import templates from './templates.json';

describe('catalog', () => {
  it('has every template text, from a pinned commit', () => {
    expect(catalog.length).toBeGreaterThan(200);
    for (const t of catalog) expect(typeof (templates as Record<string, string>)[t.id]).toBe('string');
    expect(source.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(catalog.find((t) => t.id === 'macOS')?.group).toBe('global');
    expect(catalog.find((t) => t.id === 'Node')?.group).toBe('language');
  });
});

describe('search', () => {
  it('matches names, then aliases', () => {
    expect(search('node')[0]).toBe('Node');
    expect(search('vscode')).toContain('VisualStudioCode');
    expect(search('react')).toEqual(['Node']);
    expect(search('Python')[0]).toBe('Python');
    expect(search('zzzz')).toEqual([]);
    expect(search('')).toHaveLength(catalog.length);
  });
});

describe('combine', () => {
  const t = { A: '# Logs\n*.log\nbuild/\n', B: '# Build\nbuild/\n\n# More\n*.tmp\n', N: '*.log\n!keep.log\n', C: '*.log\n' };
  it('adds a heading per template and custom rules at the end', () => {
    expect(combine(['A'], t, 'secret.env\n', { dedupe: false }).text).toBe('### A ###\n# Logs\n*.log\nbuild/\n\n### Custom ###\nsecret.env\n');
  });
  it('drops duplicate patterns but keeps comments', () => {
    const r = combine(['A', 'B'], t, '', { dedupe: true });
    expect(r.text).toBe('### A ###\n# Logs\n*.log\nbuild/\n\n### B ###\n# Build\n\n# More\n*.tmp\n');
    expect(r.removed).toBe(1);
    expect(combine(['A', 'B'], t, '', { dedupe: false }).removed).toBe(0);
  });
  it('keeps a repeated pattern after a negation, because order matters there', () => {
    const r = combine(['N', 'C'], t, '', { dedupe: true });
    expect(r.text).toBe('### N ###\n*.log\n!keep.log\n\n### C ###\n*.log\n');
    expect(r.removed).toBe(0);
  });
  it('real templates: Node + macOS + VisualStudioCode, nothing selected', () => {
    const r = combine(['Node', 'macOS', 'VisualStudioCode'], templates, '# मेरे नियम\n.env.local', { dedupe: true });
    expect(r.text).toContain('node_modules/');
    expect(r.text).toContain('.DS_Store');
    expect(r.text).toContain('### Custom ###\n# मेरे नियम\n.env.local\n');
    expect(combine([], templates, '', { dedupe: true }).text).toBe('');
  });
});
