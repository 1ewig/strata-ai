'use client';

import React from 'react';
import type { Segment } from '@/agent/client/segments';
import WorkGroupCard from './WorkGroupCard';
import ThoughtAccordion from './ThoughtAccordion';
import ToolCallCard from './ToolCallCard';
import NarrationText from './NarrationText';

const WORK_SEGMENT_TYPES = new Set(['work-group', 'reasoning', 'tool', 'narration']);

/** True when the segment belongs on the agent process timeline, not the answer bubble. */
export function isWorkSegment(segment: Segment): boolean {
  return WORK_SEGMENT_TYPES.has(segment.type);
}

export interface WorkTimelineProps {
  segment: Segment;
  isStreaming?: boolean;
  isLastSegment?: boolean;
}

/**
 * Renders one process-timeline row: a folded work group, a live thought,
 * a tool card, or interstitial narration. The assistant bubble composes this
 * and keeps the final answer plus footer to itself.
 */
function WorkTimeline({
  segment,
  isStreaming = false,
  isLastSegment = false,
}: WorkTimelineProps) {
  if (segment.type === 'work-group' && segment.items && segment.items.length > 0) {
    return <WorkGroupCard items={segment.items} isStreaming={isStreaming} />;
  }

  if (segment.type === 'reasoning' && segment.content) {
    return (
      <ThoughtAccordion
        text={segment.content}
        isThinking={isStreaming && isLastSegment}
      />
    );
  }

  if (segment.type === 'tool') {
    return <ToolCallCard part={segment.part} />;
  }

  if (segment.type === 'narration') {
    return <NarrationText content={segment.content || ''} />;
  }

  return null;
}

export default React.memo(WorkTimeline);
