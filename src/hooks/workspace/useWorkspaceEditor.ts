'use client';

import { useState, useCallback } from 'react';
import type { WorkspaceFile } from '@/lib/db/schemas';
import { MAX_FILE_CHARS } from '@/lib/limits';
import { isMarkdownFile } from '@/lib/code/languages';
import { useCopyClipboard } from '@/hooks/common/useCopyClipboard';
import { downloadWorkspaceFile } from '@/lib/workspace/download';

/** Options required by the useWorkspaceEditor hook. */
export interface UseWorkspaceEditorOptions {
  activeFile: WorkspaceFile | null;
  onUpdateFile: (file: WorkspaceFile) => void;
  onDeleteFile: (fileId: string) => void;
  onSelectFile: (fileId: string) => void;
}

/**
 * Encapsulates stateful editing, deletion, and view-mode mechanics for the WorkspaceDrawer.
 */
export function useWorkspaceEditor({
  activeFile,
  onUpdateFile,
  onDeleteFile,
  onSelectFile,
}: UseWorkspaceEditorOptions) {
  const [isEditing, setIsEditing] = useState(false);
  const [contentValue, setContentValue] = useState(activeFile?.content || '');
  const [fileToDelete, setFileToDelete] = useState<WorkspaceFile | null>(null);
  const [markdownViewMode, setMarkdownViewMode] = useState<'preview' | 'source'>('preview');

  const { copied, copy } = useCopyClipboard();

  const handleStartEditing = useCallback(() => {
    setContentValue(activeFile?.content || '');
    setIsEditing(true);
  }, [activeFile?.content]);

  const handleCancelEditing = useCallback(() => {
    setIsEditing(false);
  }, []);

  const isFileOverLimit = isEditing && contentValue.length > MAX_FILE_CHARS;
  const isFileWarning = isEditing && contentValue.length > MAX_FILE_CHARS * 0.9 && !isFileOverLimit;

  const handleSaveEdit = useCallback(() => {
    if (!activeFile || isFileOverLimit) return;
    onUpdateFile({
      ...activeFile,
      content: contentValue,
      updatedAt: new Date().toISOString(),
    });
    setIsEditing(false);
  }, [activeFile, contentValue, isFileOverLimit, onUpdateFile]);

  const handleSelectFile = useCallback(
    (fileId: string) => {
      setIsEditing(false);
      onSelectFile(fileId);
    },
    [onSelectFile],
  );

  const handleRequestDelete = useCallback((file: WorkspaceFile) => {
    setFileToDelete(file);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (fileToDelete) {
      onDeleteFile(fileToDelete.id);
      setFileToDelete(null);
    }
  }, [fileToDelete, onDeleteFile]);

  const handleCancelDelete = useCallback(() => {
    setFileToDelete(null);
  }, []);

  const handleCopyContent = useCallback(() => {
    if (activeFile?.content) {
      copy(activeFile.content);
    }
  }, [activeFile?.content, copy]);

  const handleDownloadFile = useCallback(() => {
    if (activeFile) {
      downloadWorkspaceFile(activeFile);
    }
  }, [activeFile]);

  const isMarkdown = isMarkdownFile(activeFile?.name, activeFile?.language);

  return {
    isEditing,
    contentValue,
    setContentValue,
    fileToDelete,
    markdownViewMode,
    setMarkdownViewMode,
    isFileOverLimit,
    isFileWarning,
    isMarkdown,
    copied,
    handleStartEditing,
    handleCancelEditing,
    handleSaveEdit,
    handleSelectFile,
    handleRequestDelete,
    handleConfirmDelete,
    handleCancelDelete,
    handleCopyContent,
    handleDownloadFile,
  };
}
