'use client';

import { useState, useCallback, useMemo } from 'react';
import type { WorkspaceFile } from '@/lib/db/schemas';
import { detectLanguage } from '@/lib/code/languages';
import { validateFileRename } from '@/lib/workspace/file-name';

export interface UseWorkspaceFileRenameOptions {
  files: WorkspaceFile[];
  onUpdateFile: (file: WorkspaceFile) => void;
}

/**
 * Owns workspace file rename state for the shared RenamePrompt: which file is
 * being renamed, validation errors, and applying the new name (and detected language).
 */
export function useWorkspaceFileRename({ files, onUpdateFile }: UseWorkspaceFileRenameOptions) {
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);

  const renamingFile = useMemo(
    () => files.find((file) => file.id === renamingFileId) ?? null,
    [files, renamingFileId],
  );

  const startRename = useCallback((fileId: string) => {
    setRenameError(null);
    setRenamingFileId(fileId);
  }, []);

  const cancelRename = useCallback(() => {
    setRenamingFileId(null);
    setRenameError(null);
  }, []);

  const submitRename = useCallback(
    (fileId: string, rawName: string) => {
      const file = files.find((f) => f.id === fileId);
      if (!file) {
        cancelRename();
        return;
      }

      const result = validateFileRename(rawName, files, fileId);
      if (!result.ok) {
        setRenameError(result.error);
        return;
      }

      if (result.name !== file.name) {
        onUpdateFile({
          ...file,
          name: result.name,
          language: detectLanguage(result.name),
          updatedAt: new Date().toISOString(),
        });
      }
      cancelRename();
    },
    [files, onUpdateFile, cancelRename],
  );

  return { renamingFile, renameError, startRename, cancelRename, submitRename };
}
