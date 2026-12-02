import { describe, expect, it } from 'bun:test';
import type { WorkspaceFile } from '@/lib/db/schemas';
import {
  resolveCreatedFileName,
  validateFileCreate,
  validateFileRename,
} from '@/lib/workspace/file-name';

function makeFile(id: string, name: string): WorkspaceFile {
  return {
    id,
    name,
    content: '',
    language: 'markdown',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };
}

const FILES = [makeFile('a', 'notes.md'), makeFile('b', 'App.ts')];

describe('validateFileRename', () => {
  it('accepts a new unique name and trims it', () => {
    expect(validateFileRename('  plan.md  ', FILES, 'a')).toEqual({ ok: true, name: 'plan.md' });
  });

  it('rejects an empty or whitespace-only name', () => {
    expect(validateFileRename('', FILES, 'a').ok).toBe(false);
    expect(validateFileRename('   ', FILES, 'a').ok).toBe(false);
  });

  it('rejects a case-insensitive collision with another file', () => {
    const result = validateFileRename('app.TS', FILES, 'a');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('app.TS');
  });

  it('allows keeping or re-casing the file\u2019s own name', () => {
    expect(validateFileRename('notes.md', FILES, 'a')).toEqual({ ok: true, name: 'notes.md' });
    expect(validateFileRename('Notes.md', FILES, 'a')).toEqual({ ok: true, name: 'Notes.md' });
  });
});

describe('resolveCreatedFileName', () => {
  it('appends .md when no extension is present', () => {
    expect(resolveCreatedFileName('  notes  ')).toBe('notes.md');
  });

  it('keeps an existing extension and Dockerfile', () => {
    expect(resolveCreatedFileName('app.ts')).toBe('app.ts');
    expect(resolveCreatedFileName('Dockerfile')).toBe('Dockerfile');
  });
});

describe('validateFileCreate', () => {
  it('accepts a unique name and resolves a missing extension', () => {
    expect(validateFileCreate('  plan  ', FILES)).toEqual({ ok: true, name: 'plan.md' });
    expect(validateFileCreate('lib.ts', FILES)).toEqual({ ok: true, name: 'lib.ts' });
  });

  it('rejects an empty or whitespace-only name', () => {
    expect(validateFileCreate('', FILES).ok).toBe(false);
    expect(validateFileCreate('   ', FILES).ok).toBe(false);
  });

  it('rejects a collision against the resolved name', () => {
    const byBareName = validateFileCreate('notes', FILES);
    expect(byBareName.ok).toBe(false);
    if (!byBareName.ok) expect(byBareName.error).toContain('notes.md');

    const byExact = validateFileCreate('App.ts', FILES);
    expect(byExact.ok).toBe(false);
  });
});
