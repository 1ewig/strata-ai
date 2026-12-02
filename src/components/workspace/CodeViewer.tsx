'use client';

import React, { useMemo } from 'react';
import { CODE_SURFACE } from '@/lib/code/code-surface';
import { highlightCodeLines } from '@/lib/code/syntax-highlighter';

interface CodeViewerProps {
  /** The raw code content to display. */
  code: string;
  /** File name (e.g. 'index.html', 'app.ts') or language identifier. */
  filenameOrLanguage: string;
}

/**
 * High-performance, syntax-highlighted code viewer with perfectly aligned
 * line numbers, subtle row hover highlighting, and Milo theme token styling.
 */
export default React.memo(function CodeViewer({
  code,
  filenameOrLanguage,
}: CodeViewerProps) {
  // Split code into syntax-highlighted HTML lines
  const lines = useMemo(
    () => highlightCodeLines(code, filenameOrLanguage),
    [code, filenameOrLanguage]
  );

  return (
    <div
      className="overflow-x-auto w-full font-mono text-label select-text overscroll-x-contain"
      style={{ lineHeight: CODE_SURFACE.lineHeight }}
    >
      <table className="w-full border-collapse table-fixed">
        <tbody>
          {lines.map((lineHtml, index) => (
            <tr
              key={index}
              className="hover:bg-surface-hover/30 transition-colors [content-visibility:auto] [contain-intrinsic-size:0_26px]"
            >
              {/* Line Number Gutter */}
              <td
                aria-hidden="true"
                className="select-none text-center py-0 text-text-faint font-mono text-label whitespace-nowrap border-r border-edge-raised align-top"
                style={{
                  width: CODE_SURFACE.gutterWidth,
                  paddingLeft: CODE_SURFACE.gutterPaddingX,
                  paddingRight: CODE_SURFACE.gutterPaddingX,
                }}
              >
                {index + 1}
              </td>

              {/* Highlighted Code Line */}
              <td
                className="py-0 text-text-primary whitespace-pre align-top font-mono text-label"
                style={{
                  paddingLeft: CODE_SURFACE.codePaddingLeft,
                  paddingRight: CODE_SURFACE.codePaddingRight,
                }}
              >
                <span dangerouslySetInnerHTML={{ __html: lineHtml || '&nbsp;' }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
