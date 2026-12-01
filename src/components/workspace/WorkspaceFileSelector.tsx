'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, FileText, FileCode2, Plus, Edit3 } from 'lucide-react';
import { WorkspaceFile } from '@/lib/db/schemas';
import { MAX_FILES_PER_WORKSPACE } from '@/lib/limits';
import { isMarkdownFile } from '@/lib/code/languages';
import WorkspaceFileRenameEditor from './WorkspaceFileRenameEditor';

interface WorkspaceFileSelectorProps {
  files: WorkspaceFile[];
  activeFile: WorkspaceFile | null;
  onSelectFile: (fileId: string) => void;
  onCreateNewClick: () => void;
  /** Id of the file currently being renamed inline, if any. */
  renamingFileId: string | null;
  renameError: string | null;
  onStartRename: (fileId: string) => void;
  onSubmitRename: (fileId: string, name: string) => void;
  onCancelRename: () => void;
}

/**
 * Dropdown selector for switching workspace files, showing active file status,
 * an always-visible inline rename button per file, and the "Create New File" trigger.
 */
export default React.memo(function WorkspaceFileSelector({
  files,
  activeFile,
  onSelectFile,
  onCreateNewClick,
  renamingFileId,
  renameError,
  onStartRename,
  onSubmitRename,
  onCancelRename,
}: WorkspaceFileSelectorProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Abandon any in-progress rename when the menu closes.
  useEffect(() => {
    if (!isDropdownOpen) onCancelRename();
  }, [isDropdownOpen, onCancelRename]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isCurrentMarkdown = isMarkdownFile(activeFile?.name, activeFile?.language);
  const isMaxFilesReached = files.length >= MAX_FILES_PER_WORKSPACE;

  return (
    <div className="relative" ref={dropdownRef}>
      {files.length > 0 ? (
        <button
          type="button"
          onClick={() => setIsDropdownOpen((prev) => !prev)}
          className="flex items-center gap-2 bg-transparent border-0 px-1 py-1 text-label font-semibold text-text-bright hover:opacity-80 active:scale-[0.98] transition-all duration-150 cursor-pointer max-w-[200px] sm:max-w-[280px]"
        >
          {isCurrentMarkdown ? (
            <FileText className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <FileCode2 className="w-4 h-4 text-primary shrink-0" />
          )}
          <span className="truncate flex-1 text-left">{activeFile?.name || 'Select File'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-text-muted shrink-0 transition-transform duration-200 ${
              isDropdownOpen ? 'rotate-180 text-text-primary' : ''
            }`}
          />
        </button>
      ) : (
        <div className="flex items-center gap-1.5 text-label font-semibold text-text-muted px-2 py-1">
          <FileText className="w-4 h-4 text-text-faint" />
          <span>No Files</span>
        </div>
      )}

      {isDropdownOpen && files.length > 0 && (
        <div className="absolute mt-1.5 left-0 w-72 max-w-[calc(100vw-3rem)] bg-surface-elevated border border-edge-hover rounded-xl shadow-card-lg overflow-hidden text-caption z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-2 border-b border-edge-raised font-semibold text-text-muted text-micro uppercase tracking-wider flex items-center justify-between">
            <span>Workspace Files</span>
            <span className="font-mono text-micro text-text-muted font-medium tabular-nums normal-case">
              {files.length}/{MAX_FILES_PER_WORKSPACE} files
            </span>
          </div>

          <div className="py-1 max-h-56 overflow-y-auto">
            {files.map((f) => {
              const isActive = f.id === activeFile?.id;
              const isMd = isMarkdownFile(f.name, f.language);

              if (f.id === renamingFileId) {
                return (
                  <WorkspaceFileRenameEditor
                    key={f.id}
                    initialName={f.name}
                    error={renameError}
                    onSave={(name) => onSubmitRename(f.id, name)}
                    onCancel={onCancelRename}
                  />
                );
              }

              return (
                <div
                  key={f.id}
                  className={`flex items-center transition-all duration-150 ${
                    isActive ? 'bg-primary-soft text-primary font-semibold' : 'text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFile(f.id);
                      setIsDropdownOpen(false);
                    }}
                    className="flex-1 min-w-0 text-left pl-3 pr-1 py-2 flex items-center gap-2.5 active:scale-[0.99] transition-all duration-150 cursor-pointer"
                  >
                    {isMd ? (
                      <FileText
                        className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-primary' : 'text-text-muted'}`}
                      />
                    ) : (
                      <FileCode2
                        className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-primary' : 'text-text-muted'}`}
                      />
                    )}
                    <span className="truncate">{f.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartRename(f.id)}
                    className="p-1.5 mr-1.5 shrink-0 text-text-muted hover:text-text-primary hover:bg-surface-elevated active:scale-90 rounded-lg transition-all duration-150 cursor-pointer"
                    title={`Rename ${f.name}`}
                    aria-label={`Rename ${f.name}`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer Plus Button */}
          <div className="p-1 border-t border-edge-raised">
            <button
              type="button"
              onClick={() => {
                if (isMaxFilesReached) return;
                setIsDropdownOpen(false);
                onCreateNewClick();
              }}
              disabled={isMaxFilesReached}
              className={`group w-full flex items-center gap-2 px-3 py-2 rounded-lg text-caption font-semibold transition-all duration-150 cursor-pointer ${
                isMaxFilesReached
                  ? 'opacity-40 cursor-not-allowed text-text-muted'
                  : 'text-primary hover:bg-primary-soft/60 active:scale-[0.98]'
              }`}
              title={
                isMaxFilesReached
                  ? `Maximum ${MAX_FILES_PER_WORKSPACE} files per workspace reached.`
                  : 'Create new file'
              }
            >
              <Plus className="w-3.5 h-3.5 text-primary transition-transform duration-200 group-hover:rotate-90" />
              <span>Create New File</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
