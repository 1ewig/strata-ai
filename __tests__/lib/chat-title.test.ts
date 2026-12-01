import { describe, expect, it } from 'bun:test';
import { validateChatTitle } from '@/lib/chat/title';

describe('validateChatTitle', () => {
  it('accepts a title and trims it', () => {
    expect(validateChatTitle('  Architecture notes  ')).toEqual({
      ok: true,
      title: 'Architecture notes',
    });
  });

  it('rejects an empty or whitespace-only title', () => {
    expect(validateChatTitle('')).toEqual({ ok: false, error: 'Chat title cannot be empty.' });
    expect(validateChatTitle('   ')).toEqual({ ok: false, error: 'Chat title cannot be empty.' });
  });
});
