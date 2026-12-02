'use client';

import React from 'react';
import { Folder } from 'lucide-react';
import { WorkspaceFile } from '@/lib/db/schemas';

/** Props for the FilesButton component. */
export interface FilesButtonProps {
  files?: WorkspaceFile[];
  onOpenDrawer: () => void;
}

/**
 * Workspace files drawer button, visible on all viewports.
 * Framed icon button on mobile; borderless label trigger on desktop.
 */
export default function FilesButton({ files, onOpenDrawer }: FilesButtonProps) {
  return (
    <button
      id="header-files-btn"
      type="button"
      onClick={onOpenDrawer}
      className="flex items-center gap-1.5 p-2 rounded-xl border border-edge-raised hover:border-edge-hover bg-surface-raised/80 hover:bg-surface-hover shadow-button sm:px-2 sm:py-1.5 sm:rounded-lg sm:border-transparent sm:hover:border-transparent sm:bg-transparent sm:hover:bg-surface-hover/60 sm:shadow-none text-text-secondary hover:text-text-primary transition-all duration-150 active:scale-[0.98] cursor-pointer shrink-0 select-none group"
      title={`Open Workspace Files Drawer (${files?.length ?? 0} ${files?.length === 1 ? 'file' : 'files'})`}
      aria-label="Open Workspace Files Drawer"
    >
      <Folder className="w-4 h-4 text-text-muted group-hover:text-primary transition-transform duration-150 group-hover:scale-105" />
      <span className="hidden sm:inline text-caption sm:text-label font-semibold text-text-secondary group-hover:text-text-primary transition-colors">
        Files
      </span>
    </button>
  );
}
