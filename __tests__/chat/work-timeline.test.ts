import { describe, it, expect } from 'bun:test';
import { isWorkSegment } from '@/components/chat/work/WorkTimeline';
import type { Segment } from '@/agent/client/segments';

const seg = (type: Segment['type']): Segment => ({ type, key: type });

describe('isWorkSegment', () => {
  it('treats process timeline types as work', () => {
    expect(isWorkSegment(seg('work-group'))).toBe(true);
    expect(isWorkSegment(seg('reasoning'))).toBe(true);
    expect(isWorkSegment(seg('tool'))).toBe(true);
    expect(isWorkSegment(seg('narration'))).toBe(true);
  });

  it('leaves the answer bubble and user slices out of the timeline', () => {
    expect(isWorkSegment(seg('text'))).toBe(false);
    expect(isWorkSegment(seg('user-text'))).toBe(false);
    expect(isWorkSegment(seg('user-images'))).toBe(false);
    expect(isWorkSegment(seg('user-documents'))).toBe(false);
  });
});
