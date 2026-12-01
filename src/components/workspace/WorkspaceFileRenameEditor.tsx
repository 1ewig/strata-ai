'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';

interface WorkspaceFileRenameEditorProps {
  initialName: string;
  /** Validation error from the last save attempt. Hidden again once the user edits. */
  error: string | null;
  onSave: (name: string) => void;
  onCancel: () => void;
}

/**
 * Inline text editor for renaming a workspace file inside the file menu.
 * Enter saves, Escape cancels.
 */
export default function WorkspaceFileRenameEditor({
  initialName,
  error,
  onSave,
  onCancel,
}: WorkspaceFileRenameEditorProps) {
  const [name, setName] = useState(initialName);
  const [isDirty, setIsDirty] = useState(false);

  const handleSave = () => {
    setIsDirty(false);
    onSave(name);
  };

  return (
    <div className="px-1.5 py-1">
      <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-surface-base border border-edge-hover">
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setIsDirty(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              onCancel();
            }
          }}
          aria-label="File name"
          aria-invalid={Boolean(error) && !isDirty}
          className="flex-1 bg-surface-elevated border border-edge-raised rounded px-2 py-1 text-label text-text-bright focus:outline-none focus:border-primary min-w-0"
          autoFocus
        />
        <button
          type="button"
          onClick={handleSave}
          className="p-1 text-primary hover:bg-primary-soft active:scale-90 rounded transition-all duration-150 cursor-pointer"
          title="Save name"
          aria-label="Save name"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 text-text-muted hover:text-text-primary active:scale-90 rounded transition-all duration-150 cursor-pointer"
          title="Cancel"
          aria-label="Cancel rename"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {error && !isDirty && (
        <p role="alert" className="mt-1 px-2 text-micro text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
