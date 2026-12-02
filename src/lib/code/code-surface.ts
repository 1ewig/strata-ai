/**
 * Shared chrome for the workspace code viewer and CodeMirror editor.
 *
 * Concrete values (not CSS variables) so CodeMirror's constructable
 * stylesheet and the viewer's inline styles always resolve the same way.
 */
export const CODE_SURFACE = {
  lineHeight: '1.625',
  gutterWidth: '3rem',
  gutterPaddingX: '0.5rem',
  codePaddingLeft: '1rem',
  codePaddingRight: '0.5rem',
} as const;
