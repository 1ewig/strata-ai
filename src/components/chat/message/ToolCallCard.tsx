'use client';

import React, { useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Loader2, XCircle, type LucideIcon } from 'lucide-react';
import { resolveToolDisplay } from '../tools/resolver';
import type { ToolInvocationLike } from '@/agent/client/segments';
import { accordionVariants, toolEntranceVariants } from '@/constants/animations';

/**
 * Card rendering a single AI tool invocation: status icon and badge in the header, plus a
 * collapsible body showing the pre-built summary and the raw arguments and result.
 * Presentation only - all display data is prepared by the resolver in `tools/resolver.tsx`.
 * @param label - Display name of the tool.
 * @param badge - Short status label shown next to the tool name (e.g. "Read", "Updated").
 * @param icon - Lucide icon component representing the tool.
 * @param accentText - Tailwind color class applied to icons and accent text.
 * @param status - Lifecycle state of the invocation: loading, success, or error.
 * @param summary - Pre-built ReactNode describing the invocation outcome, shown in the expanded body.
 * @param rawArgs - Original tool arguments, pretty-printed in the details block.
 * @param rawResult - Original tool result, pretty-printed in the details block.
 */
interface ToolCallCardProps {
  part?: ToolInvocationLike;
  label?: string;
  icon?: LucideIcon;
  accentText?: string;
  status?: 'loading' | 'success' | 'error';
  summary?: ReactNode;
  entranceDelay?: number;
}

function ToolCallCard({
  part,
  label: explicitLabel,
  icon: ExplicitIcon,
  accentText: explicitAccentText,
  status: explicitStatus,
  summary: explicitSummary,
  entranceDelay = 0,
}: ToolCallCardProps) {
  const resolved = React.useMemo(() => {
    if (part) {
      return resolveToolDisplay(part);
    }
    return null;
  }, [part]);

  const label = resolved?.label || explicitLabel || 'Tool Call';
  const Icon = resolved?.icon;
  const accentText = resolved?.accentText || explicitAccentText || 'text-info';
  const status = resolved?.status || explicitStatus || 'success';
  const summary = resolved?.summary || explicitSummary;

  const [isOpen, setIsOpen] = useState(false);
  const isLoading = status === 'loading';
  const isError = status === 'error';

  return (
    <motion.div
      variants={toolEntranceVariants}
      custom={entranceDelay}
      initial="hidden"
      animate="visible"
      className="my-1 w-full text-caption relative"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-fit flex items-center gap-1.5 py-1 text-text-muted hover:text-text-primary active:scale-[0.99] transition-all duration-150 text-left font-mono text-caption cursor-pointer group"
      >
        {/* Tool icon stays visible on the left at all times */}
        {isError ? (
          <XCircle className="w-3.5 h-3.5 text-danger shrink-0" />
        ) : Icon ? (
          <Icon className={`w-3.5 h-3.5 ${accentText} shrink-0`} />
        ) : ExplicitIcon ? (
          <ExplicitIcon className={`w-3.5 h-3.5 ${accentText} shrink-0`} />
        ) : null}
        <span className="font-semibold text-text-secondary group-hover:text-text-primary truncate">{label}</span>
        {isLoading && (
          <Loader2 className="w-3.5 h-3.5 text-info animate-spin shrink-0" />
        )}
        <div className="flex items-center gap-1 text-text-muted group-hover:text-text-primary transition-colors">
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ease-out ${
              isOpen ? 'rotate-180 text-text-primary' : ''
            }`}
          />
        </div>
      </button>

      {/* Expanded content showing minimal summary */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="tool-summary-content"
            variants={accordionVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="overflow-hidden"
          >
            <div className="pl-5 pt-0.5 pb-1 min-w-0 text-label text-text-secondary select-text cursor-text">
              {summary}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/**
 * Custom props comparator for React.memo(ToolCallCard) that prevents main-thread re-renders
 * while multi-kilobyte file argument strings (e.g. writeFile / editFile content) stream in.
 */
function areToolCallCardPropsEqual(prevProps: ToolCallCardProps, nextProps: ToolCallCardProps): boolean {
  if (
    prevProps.label !== nextProps.label ||
    prevProps.status !== nextProps.status ||
    prevProps.entranceDelay !== nextProps.entranceDelay
  ) {
    return false;
  }

  const prevPart = prevProps.part;
  const nextPart = nextProps.part;

  if (!prevPart && !nextPart) return true;
  if (!prevPart || !nextPart) return false;

  const prevInv = (prevPart.toolInvocation && typeof prevPart.toolInvocation === 'object'
    ? prevPart.toolInvocation
    : prevPart) as ToolInvocationLike;
  const nextInv = (nextPart.toolInvocation && typeof nextPart.toolInvocation === 'object'
    ? nextPart.toolInvocation
    : nextPart) as ToolInvocationLike;

  const prevId = prevInv.toolCallId || prevInv.id || prevPart.id;
  const nextId = nextInv.toolCallId || nextInv.id || nextPart.id;
  if (prevId !== nextId) return false;

  const prevState = prevInv.state || prevPart.state;
  const nextState = nextInv.state || nextPart.state;
  if (prevState !== nextState) return false;

  const prevName = prevInv.toolName || prevInv.name || prevPart.toolName;
  const nextName = nextInv.toolName || nextInv.name || nextPart.toolName;
  if (prevName !== nextName) return false;

  // On terminal states (output-available or result), re-render if success or error output changes.
  if (nextState === 'output-available' || nextState === 'result') {
    const prevRes = (prevInv.result || prevInv.output) as Record<string, unknown> | undefined;
    const nextRes = (nextInv.result || nextInv.output) as Record<string, unknown> | undefined;
    if (prevRes?.success !== nextRes?.success || prevRes?.error !== nextRes?.error) return false;
  }

  // During active streaming/loading state, skip re-renders caused by growing args/input strings!
  return true;
}

export default React.memo(ToolCallCard, areToolCallCardPropsEqual);
