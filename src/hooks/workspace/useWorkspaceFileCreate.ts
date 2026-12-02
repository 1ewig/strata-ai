'use client';

import { useState, useCallback } from 'react';
import type { WorkspaceFile } from '@/lib/db/schemas';
import { MAX_FILES_PER_WORKSPACE } from '@/lib/limits';
import { validateFileCreate } from '@/lib/workspace/file-name';

export interface UseWorkspaceFileCreateOptions {
  files: WorkspaceFile[];
  onCreateFile: (name: string, content?: string) => void;
}

/**
 * Owns workspace file-create overlay state for the shared RenamePrompt:
 * open/close, validation errors, and applying a resolved unique name.
 */
export function useWorkspaceFileCreate({ files, onCreateFile }: UseWorkspaceFileCreateOptions) {
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const startCreate = useCallback(() => {
    setCreateError(null);
    setIsCreating(true);
  }, []);

  const cancelCreate = useCallback(() => {
    setIsCreating(false);
    setCreateError(null);
  }, []);

  const submitCreate = useCallback(
    (rawName: string) => {
      if (files.length >= MAX_FILES_PER_WORKSPACE) {
        setCreateError(`Maximum ${MAX_FILES_PER_WORKSPACE} files per workspace reached.`);
        return;
      }

      const result = validateFileCreate(rawName, files);
      if (!result.ok) {
        setCreateError(result.error);
        return;
      }

      onCreateFile(result.name, '');
      cancelCreate();
    },
    [files, onCreateFile, cancelCreate],
  );

  return { isCreating, createError, startCreate, cancelCreate, submitCreate };
}
