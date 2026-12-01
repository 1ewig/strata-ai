'use client';

import React from 'react';
import CodeMirrorEditor from './CodeMirrorEditor';

interface WorkspaceEditorProps {
  /** Read-only file name, used to pick the syntax grammar. */
  fileName: string;
  contentValue: string;
  onContentChange: (content: string) => void;
}

/**
 * Inline editor for workspace files: a full-body, syntax-highlighted CodeMirror
 * surface that mirrors the read-only viewer.
 */
export default React.memo(function WorkspaceEditor({
  fileName,
  contentValue,
  onContentChange,
}: WorkspaceEditorProps) {
  return <CodeMirrorEditor value={contentValue} fileName={fileName} onChange={onContentChange} />;
});
