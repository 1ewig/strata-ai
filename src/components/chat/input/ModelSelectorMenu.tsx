'use client';

import React from 'react';
import { ChevronDown, Settings } from 'lucide-react';
import { useModelSelectorMenu } from '@/hooks/chat/useModelSelectorMenu';
import BottomSheet from '@/components/ui/BottomSheet';
import ModelSelectorPanel from './ModelSelectorPanel';

/** Props for the ModelSelectorMenu dropdown. */
interface ModelSelectorMenuProps {
  model: string;
  thinkingLevel: string;
  onModelSelect: (modelId: string) => void;
  onThinkingLevelChange: (level: string) => void;
  dropDirection?: 'up' | 'down';
  align?: 'left' | 'right';
  id?: string;
  className?: string;
  disabled?: boolean;
  /** Named model + effort trigger. When false, render the compact gear icon. */
  labeled?: boolean;
}

/**
 * Model selector menu: a dropdown popover on tablet/desktop, a bottom sheet on mobile.
 * Uses useModelSelectorMenu to manage subview transitions and dismissal.
 */
export default function ModelSelectorMenu({
  model,
  thinkingLevel,
  onModelSelect,
  onThinkingLevelChange,
  dropDirection = 'down',
  align = 'right',
  id,
  className = '',
  disabled = false,
  labeled = false,
}: ModelSelectorMenuProps) {
  const {
    isOpen,
    isMobile,
    view,
    setView,
    menuRef,
    currentModel,
    currentModelThinkingConfig,
    primaryModels,
    overflowModels,
    effortLabel,
    closeMenu,
    toggleMenu,
  } = useModelSelectorMenu({
    model,
    thinkingLevel,
    disabled,
  });

  const panel = (
    <ModelSelectorPanel
      view={view}
      onViewChange={setView}
      model={model}
      thinkingLevel={thinkingLevel}
      primaryModels={primaryModels}
      overflowModels={overflowModels}
      thinkingLevels={currentModelThinkingConfig?.levels}
      effortLabel={effortLabel}
      onModelSelect={(modelId) => {
        onModelSelect(modelId);
        closeMenu();
      }}
      onThinkingLevelChange={(level) => {
        onThinkingLevelChange(level);
        closeMenu();
      }}
      touch={isMobile}
    />
  );

  return (
    <div ref={menuRef} className={`relative inline-block text-left ${className}`}>
      {/* TRIGGER: gear when compact on mobile, labeled model name otherwise */}
      <button
        type="button"
        id={id || 'chat-model-selector-btn'}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-label={`Select model (current: ${currentModel?.label || 'Model'})`}
        title={
          disabled
            ? 'Model selection unavailable while responding'
            : `Model: ${currentModel?.label || 'Model'}${effortLabel ? ` (${effortLabel} effort)` : ''}`
        }
        onClick={toggleMenu}
        className={`h-8 rounded-full shrink-0 transition-all duration-150 focus:outline-none flex items-center justify-center gap-1.5 border border-transparent select-none ${
          labeled ? 'w-auto px-2.5' : 'w-8'
        } ${
          disabled
            ? 'text-text-muted opacity-40 cursor-not-allowed'
            : isOpen
              ? 'group bg-surface-hover text-text-bright ring-2 ring-primary/20 cursor-pointer'
              : 'group text-text-primary hover:bg-surface-hover active:scale-95 cursor-pointer'
        }`}
      >
        {labeled ? (
          <span className="flex items-center gap-1.5">
            <span
              className={`text-caption font-semibold truncate max-w-[7.5rem] sm:max-w-[120px] md:max-w-[160px] lg:max-w-[200px] ${
                disabled ? 'text-text-muted' : 'text-text-primary'
              }`}
            >
              {currentModel?.label || 'Model'}
            </span>
            {effortLabel && (
              <span className="text-caption font-medium text-text-muted capitalize shrink-0">
                {effortLabel}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 text-text-muted shrink-0 transition-transform duration-200 ${
                disabled
                  ? ''
                  : isOpen
                    ? 'rotate-180 text-text-primary'
                    : 'group-hover:text-text-primary'
              }`}
            />
          </span>
        ) : (
          <Settings
            className={`w-4 h-4 transition-transform duration-200 ${
              disabled
                ? 'text-text-muted'
                : isOpen
                  ? 'rotate-45 text-primary'
                  : 'text-text-muted group-hover:text-primary'
            }`}
          />
        )}
      </button>

      {/* MOBILE: bottom sheet / DESKTOP: popover menu */}
      {isMobile ? (
        <BottomSheet isOpen={isOpen} onClose={closeMenu} ariaLabel="Model settings">
          {panel}
        </BottomSheet>
      ) : (
        isOpen && (
          <div
            className={`absolute ${
              dropDirection === 'down' ? 'top-full mt-2' : 'bottom-full mb-2'
            } ${
              align === 'left' ? 'left-0' : 'right-0'
            } w-72 max-w-[calc(100vw-1.5rem)] bg-surface-elevated border border-edge-raised rounded-2xl shadow-card-lg p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100`}
          >
            {panel}
          </div>
        )
      )}
    </div>
  );
}
