import React from 'react';
import { MAX_MESSAGE_CHARS, MAX_ATTACHMENTS_PER_MESSAGE } from '@/lib/limits';
import type { ProcessedImage } from '@/lib/attachments/images';
import type { ProcessedDocument } from '@/lib/attachments/documents';
import AttachmentPreviews from './AttachmentPreviews';
import InputStatusRow from './InputStatusRow';
import { InputAttachButton, InputRightControls } from './InputToolbar';
import DropZoneOverlay from './DropZoneOverlay';
import SlashCommandMenu from './SlashCommandMenu';
import { useChatInputController } from '@/hooks/chat/useChatInputController';

/** Props for the chat input. */
interface ChatInputProps {
  onSendMessage: (text: string, images?: ProcessedImage[], documents?: ProcessedDocument[]) => void;
  onTriggerCompaction?: () => void;
  onStop?: () => void;
  isLoading: boolean;
  isCompacting?: boolean;
  model: string;
  thinkingLevel?: string;
  onModelSelect?: (modelId: string) => void;
  onThinkingLevelChange?: (level: string) => void;
  rateLimitData?: {
    remaining5h: number;
    remainingWeek: number;
    retryAfter?: number;
  } | null;
  isContextWindowExhausted?: boolean;
}

/**
 * ChatInput parent component: calls useChatInputController to manage input state,
 * and composes reusable UI blocks in either a compact single-row pill or an
 * expanded two-row card with an independent bottom toolbar row.
 */
export default React.memo(function ChatInput({
  onSendMessage,
  onTriggerCompaction,
  onStop,
  isLoading,
  isCompacting = false,
  model,
  thinkingLevel,
  onModelSelect,
  onThinkingLevelChange,
  rateLimitData,
  isContextWindowExhausted = false,
}: ChatInputProps) {
  const {
    textareaRef,
    fileInputRef,
    gridRef,
    leftSlotRef,
    rightSlotRef,
    isExpanded,
    labeledModelTrigger,
    handleTextareaFocus,
    inputValue,
    placeholder,
    attachedImages,
    attachedDocuments,
    attachError,
    totalAttachedCount,
    isAttachDisabled,
    isAttachmentCapReached,
    isDraggingOver,
    dragHandlers,
    isBlocked,
    isQuotaExhausted,
    isCharOverLimit,
    hasContent,
    blockedQuotaCopy,
    isSlashMenuOpen,
    filteredCommands,
    selectedCommandIndex,
    setSelectedCommandIndex,
    executeCommand,
    clearInput,
    handleInput,
    handleKeyDown,
    handleFilesSelected,
    handleRemoveImage,
    handleRemoveDocument,
    handleAttachClick,
    handleSend,
  } = useChatInputController({
    onSendMessage,
    onTriggerCompaction,
    isLoading,
    isCompacting,
    model,
    rateLimitData,
    isContextWindowExhausted,
  });

  const hasPendingAttachmentsOrError =
    attachedImages.length > 0 || attachedDocuments.length > 0 || Boolean(attachError);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (isLoading && onStop && !isCompacting) {
          onStop();
        } else {
          handleSend();
        }
      }}
      className="relative z-30 w-full"
    >
      {/* Floating Slash Command Menu */}
      <SlashCommandMenu
        isOpen={isSlashMenuOpen}
        commands={filteredCommands}
        selectedIndex={selectedCommandIndex}
        onSelectIndex={setSelectedCommandIndex}
        onExecute={executeCommand}
        onDismiss={clearInput}
      />

      <div
        ref={gridRef}
        {...dragHandlers}
        className={`relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center ${
          isExpanded
            ? 'gap-x-2 gap-y-2 rounded-2xl md:rounded-3xl px-3.5 pt-3 pb-2.5 sm:px-4 sm:pt-3.5 sm:pb-3'
            : 'gap-x-1.5 sm:gap-x-2 rounded-full px-2.5 py-1.5 sm:px-3 sm:py-2'
        } bg-surface-raised/95 dark:bg-surface-raised/90 backdrop-blur-xl border ${
          isCompacting
            ? 'border-primary/40 bg-primary-soft/10'
            : isBlocked
              ? 'border-danger/40 bg-danger-soft/20'
              : isDraggingOver
                ? 'border-primary shadow-glow-primary/30 ring-2 ring-primary/20'
                : 'border-edge-raised hover:border-primary/60 focus-within:border-primary/60 focus-within:shadow-glow-primary/20'
        } transition-[border-color,box-shadow,background-color] duration-150 shadow-card`}
      >
        {/* Floating Drop Zone Overlay */}
        <DropZoneOverlay
          isVisible={isDraggingOver}
          isAttachDisabled={isAttachDisabled}
          isCompact={!isExpanded}
          disabledReason={
            isAttachmentCapReached
              ? `Maximum of ${MAX_ATTACHMENTS_PER_MESSAGE} attachments reached`
              : 'Attachment unavailable'
          }
        />

        {/* Hidden file picker */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/*,.md,.markdown,.csv,.tsv,.json,.yaml,.yml,.ts,.js,.jsx,.tsx,.py,.sql,.rs,.go,.html,.css,.sh,.java,.c,.cpp"
          multiple
          hidden
          onChange={handleFilesSelected}
        />

        {/* Pending attachments (always forces expanded mode) */}
        {hasPendingAttachmentsOrError && (
          <div className="col-span-3 min-w-0">
            <AttachmentPreviews
              images={attachedImages}
              documents={attachedDocuments}
              error={attachError}
              onRemoveImage={handleRemoveImage}
              onRemoveDocument={handleRemoveDocument}
            />
          </div>
        )}

        {/* Text Field Input, Compacting Notice, or Blocking Warning (single mounted instance) */}
        <div className={isExpanded ? 'col-span-3 min-w-0' : 'col-start-2 row-start-1 min-w-0'}>
          <InputStatusRow
            isCompacting={isCompacting}
            isBlocked={isBlocked}
            isContextWindowExhausted={isContextWindowExhausted}
            blockedQuotaCopy={blockedQuotaCopy}
            onTriggerCompaction={onTriggerCompaction}
            isLoading={isLoading}
            isExpanded={isExpanded}
            value={inputValue}
            placeholder={placeholder}
            charLimit={MAX_MESSAGE_CHARS}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            onFocus={handleTextareaFocus}
            textareaRef={textareaRef}
          />
        </div>

        {/* Left Control Slot: Attach Button */}
        <div
          ref={leftSlotRef}
          className={isExpanded ? 'col-start-1 justify-self-start pt-0.5' : 'col-start-1 row-start-1 shrink-0'}
        >
          <InputAttachButton
            isAttachDisabled={isAttachDisabled}
            isAttachmentCapReached={isAttachmentCapReached}
            attachedCount={totalAttachedCount}
            maxAttachments={MAX_ATTACHMENTS_PER_MESSAGE}
            onAttachClick={handleAttachClick}
          />
        </div>

        {/* Right Control Slot: Model Selector & Send/Stop Button */}
        <div
          ref={rightSlotRef}
          className={
            isExpanded
              ? 'col-start-3 justify-self-end pt-0.5 shrink-0'
              : 'col-start-3 row-start-1 justify-self-end shrink-0'
          }
        >
          <InputRightControls
            model={model}
            thinkingLevel={thinkingLevel}
            onModelSelect={onModelSelect}
            onThinkingLevelChange={onThinkingLevelChange}
            isLoading={isLoading}
            labeled={labeledModelTrigger}
            isCompacting={isCompacting}
            onStop={onStop}
            hasContent={hasContent}
            isBlocked={isBlocked}
            isCharOverLimit={isCharOverLimit}
            isQuotaExhausted={isQuotaExhausted}
            isContextWindowExhausted={isContextWindowExhausted}
            charLimit={MAX_MESSAGE_CHARS}
          />
        </div>
      </div>
    </form>
  );
});
