import { ChevronRight, ChevronLeft } from 'lucide-react';
import {
  MODELS,
  MODEL_DESCRIPTIONS,
  THINKING_LEVEL_LABELS,
} from '@/lib/ai/models';
import type { ModelSelectorView } from '@/hooks/chat/useModelSelectorMenu';

type ModelEntry = (typeof MODELS)[number];

/** Props for the model selector's menu body. */
export interface ModelSelectorPanelProps {
  view: ModelSelectorView;
  onViewChange: (view: ModelSelectorView) => void;
  model: string;
  thinkingLevel: string;
  primaryModels: readonly ModelEntry[];
  overflowModels: readonly ModelEntry[];
  /** Thinking levels the active model supports; undefined when it has none. */
  thinkingLevels?: readonly string[];
  effortLabel: string | null;
  onModelSelect: (modelId: string) => void;
  onThinkingLevelChange: (level: string) => void;
  /** Larger rows for touch when rendered inside the mobile bottom sheet. */
  touch?: boolean;
}

/**
 * Presentational model selector body (model list, effort and more-models subviews).
 * Shared by the desktop popover and the mobile bottom sheet.
 */
export default function ModelSelectorPanel({
  view,
  onViewChange,
  model,
  thinkingLevel,
  primaryModels,
  overflowModels,
  thinkingLevels,
  effortLabel,
  onModelSelect,
  onThinkingLevelChange,
  touch = false,
}: ModelSelectorPanelProps) {
  const rowPadding = touch ? 'py-3' : 'py-2';

  const renderModelItem = (m: ModelEntry) => {
    const isSelected = m.id === model;
    return (
      <button
        key={m.id}
        type="button"
        onClick={() => onModelSelect(m.id)}
        className={`w-full text-left px-3 ${rowPadding} rounded-xl flex items-start justify-between group transition-all duration-150 active:scale-[0.99] cursor-pointer ${
          isSelected
            ? 'bg-primary-soft text-primary font-semibold'
            : 'text-text-primary hover:bg-surface-hover'
        }`}
      >
        <div className="flex flex-col gap-0.5">
          <span
            className={`text-label font-semibold ${
              isSelected ? 'text-primary' : 'text-text-primary group-hover:text-text-bright'
            }`}
          >
            {m.label}
          </span>
          {MODEL_DESCRIPTIONS[m.id] && (
            <span
              className={`text-caption line-clamp-1 ${
                isSelected ? 'text-primary/75' : 'text-text-muted'
              }`}
            >
              {MODEL_DESCRIPTIONS[m.id]}
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="text-label">
      {/* SUBMENU HEADER */}
      {view !== 'main' && (
        <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-edge-default">
          <button
            type="button"
            onClick={() => onViewChange('main')}
            className="flex items-center gap-1 text-caption font-semibold text-text-muted hover:text-text-primary active:scale-95 px-2 py-1 rounded-lg hover:bg-surface-hover transition-all duration-150 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-caption font-semibold text-text-primary uppercase tracking-wider pr-2">
            {view === 'effort' ? 'Thinking Effort' : 'More Models'}
          </span>
        </div>
      )}

      {/* MAIN MENU VIEW */}
      {view === 'main' && (
        <>
          <div className="space-y-0.5">{primaryModels.map(renderModelItem)}</div>

          {(thinkingLevels || overflowModels.length > 0) && (
            <div className="h-px bg-edge-default my-1.5 mx-1" />
          )}

          <div className="space-y-0.5">
            {/* Effort Submenu Trigger */}
            {thinkingLevels && (
              <button
                type="button"
                onClick={() => onViewChange('effort')}
                className={`w-full flex items-center justify-between px-3 ${rowPadding} rounded-xl text-label font-medium text-text-muted hover:text-text-primary hover:bg-surface-hover active:scale-[0.98] cursor-pointer transition-all duration-150`}
              >
                <span>Effort</span>
                <div className="flex items-center gap-1">
                  <span className="text-text-faint capitalize">{effortLabel || 'Default'}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-text-muted" />
                </div>
              </button>
            )}

            {/* More Models Submenu Trigger */}
            {overflowModels.length > 0 && (
              <button
                type="button"
                onClick={() => onViewChange('more-models')}
                className={`w-full flex items-center justify-between px-3 ${rowPadding} rounded-xl text-label font-medium text-text-muted hover:text-text-primary hover:bg-surface-hover active:scale-[0.98] cursor-pointer transition-all duration-150`}
              >
                <span>More models</span>
                <ChevronRight className="w-3.5 h-3.5 text-text-muted" />
              </button>
            )}
          </div>
        </>
      )}

      {/* EFFORT OPTIONS SUBVIEW */}
      {view === 'effort' && thinkingLevels && (
        <div className="space-y-0.5">
          {thinkingLevels.map((level) => {
            const label =
              THINKING_LEVEL_LABELS[level as keyof typeof THINKING_LEVEL_LABELS] || level;
            const isSelected = thinkingLevel === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => onThinkingLevelChange(level)}
                className={`w-full flex items-center justify-between px-3 ${rowPadding} rounded-xl text-label cursor-pointer transition-all duration-150 active:scale-[0.99] ${
                  isSelected
                    ? 'bg-primary-soft text-primary font-semibold'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <span className="capitalize">{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* MORE MODELS LIST SUBVIEW */}
      {view === 'more-models' && overflowModels.length > 0 && (
        <div className={`space-y-0.5 ${touch ? '' : 'max-h-60 overflow-y-auto'}`}>
          {overflowModels.map(renderModelItem)}
        </div>
      )}
    </div>
  );
}
