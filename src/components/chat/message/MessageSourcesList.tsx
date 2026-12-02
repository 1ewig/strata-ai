'use client';

import React from 'react';
import { Globe, ExternalLink } from 'lucide-react';
import type { WebSource } from '@/lib/urls';
import { extractDomain } from '@/lib/urls';
import { FaviconImage } from '@/components/ui/FaviconImage';

export interface MessageSourcesListProps {
  sources: WebSource[];
  /** Larger rows for touch when rendered inside the mobile bottom sheet. */
  touch?: boolean;
}

/**
 * Presentational cited-source list shared by the desktop message popover
 * and the mobile bottom sheet.
 */
export default function MessageSourcesList({
  sources,
  touch = false,
}: MessageSourcesListProps) {
  const rowPadding = touch ? 'p-3' : 'p-1.5';

  return (
    <div className="flex flex-col gap-1.5">
      {!touch && (
        <div className="flex items-center gap-1.5 px-1.5 py-0.5 text-micro font-mono text-text-muted uppercase tracking-wider border-b border-edge-default/60 pb-1.5">
          <Globe className="w-3.5 h-3.5 text-info" />
          <span className="text-text-secondary font-medium">Web Sources ({sources.length})</span>
        </div>
      )}

      <div
        className={
          touch
            ? 'space-y-0.5'
            : 'max-h-60 overflow-y-auto space-y-0.5 overscroll-contain pr-0.5'
        }
      >
        {sources.map((source) => {
          const domain = extractDomain(source.url);
          return (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`group flex items-start gap-2.5 ${rowPadding} rounded-lg hover:bg-surface-hover transition-colors text-left`}
            >
              <FaviconImage
                url={source.url}
                faviconUrl={source.favicon}
                className={`${touch ? 'w-5 h-5' : 'w-4 h-4'} rounded-xs shrink-0 mt-0.5`}
              />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-caption font-medium text-text-primary group-hover:text-primary transition-colors line-clamp-1 break-words">
                  {source.title || domain}
                </span>
                <span className="text-micro font-mono text-text-muted truncate">
                  {domain}
                </span>
              </div>
              <ExternalLink
                className={`${touch ? 'w-4 h-4' : 'w-3 h-3'} text-text-muted group-hover:text-primary shrink-0 mt-0.5 transition-colors opacity-60 group-hover:opacity-100`}
              />
            </a>
          );
        })}
      </div>
    </div>
  );
}
