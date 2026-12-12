import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, Info, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { Dialog } from './Dialog';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  headerIcon?: React.ReactNode;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Please Confirm',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  headerIcon,
}: ConfirmDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    try {
      setIsSubmitting(true);
      await onConfirm();
      onClose();
    } catch (err) {
      console.error('Confirmation action error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          icon: <Trash2 className="w-5 h-5 text-red-500" />,
          btn: 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/20 shadow-md',
        };
      case 'warning':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-amber-500" />,
          btn: 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-500/20 shadow-md',
        };
      case 'info':
      default:
        return {
          icon: <Info className="w-5 h-5 text-accent-primary" />,
          btn: 'bg-text-primary text-bg-base hover:opacity-90',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="compact"
      dismissOnEscape={!isSubmitting}
      dismissOnBackdropClick={!isSubmitting}
      showCloseButton={!isSubmitting}
      contentClassName="text-center sm:text-left"
    >
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-4">
        <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center shrink-0 border border-border-subtle">
          {headerIcon || styles.icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif text-lg font-medium text-text-primary mb-1.5 leading-snug">
            {title}
          </h3>
          <div className="text-xs text-text-secondary leading-relaxed font-light">
            {message}
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 mt-6 pt-4 border-t border-border-subtle/50">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="w-full sm:w-auto px-4 py-2 rounded-full border border-border-subtle text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer disabled:opacity-50"
        >
          {cancelText}
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isSubmitting}
          className={clsx(
            'w-full sm:w-auto px-5 py-2 rounded-full text-xs uppercase tracking-wider font-medium transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2',
            styles.btn
          )}
        >
          {isSubmitting ? 'Processing...' : confirmText}
        </button>
      </div>
    </Dialog>
  );
}
