import { describe, it, expect } from 'bun:test';
import { CODE_SURFACE } from '@/lib/code/code-surface';

describe('CODE_SURFACE', () => {
  it('uses concrete length values so viewer and editor chrome cannot miss a token', () => {
    expect(CODE_SURFACE.lineHeight).toBe('1.625');
    expect(CODE_SURFACE.gutterWidth).toBe('3rem');
    expect(CODE_SURFACE.gutterPaddingX).toBe('0.5rem');
    expect(CODE_SURFACE.codePaddingLeft).toBe('1rem');
    expect(CODE_SURFACE.codePaddingRight).toBe('0.5rem');
  });
});
