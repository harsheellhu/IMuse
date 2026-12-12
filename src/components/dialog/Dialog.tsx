import React, {
  useEffect,
  useRef,
  useId,
  forwardRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { DialogPortal } from './DialogPortal';
import { useDialogStack } from './DialogContext';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

export type DialogSize = 'compact' | 'standard' | 'expanded' | 'fullscreen' | 'auto';
export type DialogMobilePresentationMode = 'auto' | 'bottom-sheet' | 'modal' | 'fullscreen';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  headerIcon?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  size?: DialogSize;
  mobilePresentation?: DialogMobilePresentationMode;
  dismissOnBackdropClick?: boolean;
  dismissOnEscape?: boolean;
  showCloseButton?: boolean;
  children: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
  contentClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  zIndex?: number;
}

export function Dialog({
  isOpen,
  onClose,
  title,
  description,
  headerIcon,
  headerActions,
  footer,
  size = 'standard',
  mobilePresentation = 'auto',
  dismissOnBackdropClick = true,
  dismissOnEscape = true,
  showCloseButton = true,
  children,
  initialFocusRef,
  className,
  contentClassName,
  headerClassName,
  bodyClassName,
  footerClassName,
  ariaLabel,
  ariaDescribedBy,
  zIndex = 10000,
}: DialogProps) {
  const dialogId = useId();
  const titleId = useId();
  const descId = useId();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  const { pushDialog, popDialog, getDialogDepth, isTopDialog } = useDialogStack();
  const { dialogSettings, motion: motionSetting } = useSettingsStore();

  useBodyScrollLock(isOpen);

  // Determine mobile bottom sheet presentation
  const effectiveMobilePresentation =
    mobilePresentation === 'auto'
      ? dialogSettings.mobilePresentation === 'modal'
        ? 'modal'
        : 'bottom-sheet'
      : mobilePresentation;

  const isBottomSheet = effectiveMobilePresentation === 'bottom-sheet';

  // Manage stack registration & focus capture/restoration
  useEffect(() => {
    if (isOpen) {
      previouslyFocusedElementRef.current = document.activeElement as HTMLElement | null;
      pushDialog({ id: dialogId, onClose, dismissOnEscape });

      // Focus management
      const timer = setTimeout(() => {
        if (initialFocusRef?.current) {
          initialFocusRef.current.focus();
        } else if (surfaceRef.current) {
          // Focus the dialog surface or first focusable input
          const focusable = surfaceRef.current.querySelector<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (focusable) {
            focusable.focus();
          } else {
            surfaceRef.current.focus();
          }
        }
      }, 50);

      return () => {
        clearTimeout(timer);
        popDialog(dialogId);
        if (previouslyFocusedElementRef.current && typeof previouslyFocusedElementRef.current.focus === 'function') {
          previouslyFocusedElementRef.current.focus();
        }
      };
    }
  }, [isOpen, dialogId, onClose, dismissOnEscape, pushDialog, popDialog, initialFocusRef]);

  // Focus trap inside the active dialog
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab' && surfaceRef.current && isTopDialog(dialogId)) {
      const focusables = surfaceRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;

      const firstEl = focusables[0];
      const lastEl = focusables[focusables.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    }
  };

  const depth = getDialogDepth(dialogId);
  const isBackgrounded = depth > 0;

  // Sizing styles
  let sizeClass = 'max-w-xl';
  switch (size) {
    case 'compact':
      sizeClass = 'max-w-md';
      break;
    case 'standard':
      sizeClass = 'max-w-xl';
      break;
    case 'expanded':
      sizeClass = 'max-w-4xl';
      break;
    case 'fullscreen':
      sizeClass = 'max-w-[96vw] max-h-[95vh] w-full h-full';
      break;
    case 'auto':
      sizeClass = 'w-auto max-w-[92vw]';
      break;
  }

  // Animation config
  const isReducedMotion = motionSetting === 'reduced' || motionSetting === 'static';
  const animDuration = isReducedMotion ? 0.05 : 0.35;
  const animEase = [0.16, 1, 0.3, 1] as const;

  return (
    <DialogPortal>
      <AnimatePresence>
        {isOpen && (
          <div
            className={clsx(
              'fixed inset-0 flex select-none overflow-hidden',
              isBottomSheet ? 'items-end md:items-center justify-center' : 'items-center justify-center',
              className
            )}
            style={{ zIndex: zIndex + depth * 10 }}
            onKeyDown={handleKeyDown}
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: animDuration }}
              className="dialog-backdrop"
              onClick={dismissOnBackdropClick ? onClose : undefined}
              aria-hidden="true"
            />

            {/* Dialog Content Surface */}
            <motion.div
              ref={surfaceRef}
              role="dialog"
              aria-modal="true"
              aria-label={typeof title === 'string' ? title : ariaLabel}
              aria-labelledby={title ? titleId : undefined}
              aria-describedby={description ? descId : ariaDescribedBy}
              tabIndex={-1}
              initial={
                isReducedMotion
                  ? { opacity: 0 }
                  : isBottomSheet
                  ? { opacity: 0, y: 30, scale: 0.98 }
                  : { opacity: 0, scale: 0.95, y: 15 }
              }
              animate={
                isBackgrounded
                  ? { opacity: 0.88, scale: 0.96, y: -10 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                isReducedMotion
                  ? { opacity: 0 }
                  : isBottomSheet
                  ? { opacity: 0, y: 25, scale: 0.98 }
                  : { opacity: 0, scale: 0.95, y: 12 }
              }
              transition={{ duration: animDuration, ease: animEase }}
              className={clsx(
                'dialog-surface relative z-10 w-full flex flex-col overflow-hidden outline-none',
                isBottomSheet ? 'dialog-bottom-sheet-mobile p-0 m-0' : 'm-4 sm:m-6',
                sizeClass,
                contentClassName
              )}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile Drag / Sheet Handle Indicator */}
              {isBottomSheet && (
                <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                  <div className="w-10 h-1 rounded-full bg-color-text-subtle/30" />
                </div>
              )}

              {/* Optional Unified Header */}
              {(title || description || showCloseButton || headerIcon || headerActions) && (
                <div
                  className={clsx(
                    'flex items-start justify-between px-6 py-4 border-b border-border-subtle/60 shrink-0 gap-3',
                    headerClassName
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {headerIcon && (
                      <div className="w-8 h-8 rounded-full bg-accent-soft text-accent-primary flex items-center justify-center shrink-0 mt-0.5">
                        {headerIcon}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {title && (
                        <h2
                          id={titleId}
                          className="font-serif text-lg md:text-xl font-medium tracking-tight text-text-primary leading-tight truncate"
                        >
                          {title}
                        </h2>
                      )}
                      {description && (
                        <p id={descId} className="text-xs text-text-secondary mt-1 font-light leading-relaxed">
                          {description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    {headerActions}
                    {showCloseButton && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface transition-colors cursor-pointer"
                        aria-label="Close dialog"
                      >
                        <X className="w-4 h-4 stroke-[1.8]" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Dialog Body Content */}
              <div className={clsx('flex-1 overflow-y-auto p-6 min-h-0', bodyClassName)}>
                {children}
              </div>

              {/* Optional Unified Footer */}
              {footer && (
                <div
                  className={clsx(
                    'px-6 py-4 border-t border-border-subtle/60 flex items-center justify-end gap-3 shrink-0 bg-surface/30',
                    footerClassName
                  )}
                >
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DialogPortal>
  );
}

// Subcomponents for compound composition
Dialog.Header = function DialogHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        'px-6 py-4 border-b border-border-subtle/60 flex items-center justify-between shrink-0 gap-3',
        className
      )}
    >
      {children}
    </div>
  );
};

Dialog.Title = function DialogTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2 className={clsx('font-serif text-lg md:text-xl font-medium tracking-tight text-text-primary', className)}>
      {children}
    </h2>
  );
};

Dialog.Description = function DialogDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={clsx('text-xs text-text-secondary mt-1 font-light leading-relaxed', className)}>{children}</p>;
};

Dialog.Body = function DialogBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={clsx('flex-1 overflow-y-auto p-6 min-h-0', className)}>{children}</div>;
};

Dialog.Footer = function DialogFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        'px-6 py-4 border-t border-border-subtle/60 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 shrink-0 bg-surface/30',
        className
      )}
    >
      {children}
    </div>
  );
};
