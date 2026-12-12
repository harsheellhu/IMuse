import React from 'react';
import { CheckCircle2, AlertCircle, Info, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { Dialog } from './Dialog';

export interface AlertDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: React.ReactNode;
  buttonText?: string;
  variant?: 'info' | 'success' | 'warning' | 'error';
  headerIcon?: React.ReactNode;
}

export function AlertDialog({
  isOpen,
  onClose,
  title = 'Notice',
  message,
  buttonText = 'Acknowledge',
  variant = 'info',
  headerIcon,
}: AlertDialogProps) {
  const getIcon = () => {
    switch (variant) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-amber-500" />;
      case 'info':
      default:
        return <Info className="w-5 h-5 text-accent-primary" />;
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="compact"
      contentClassName="text-center sm:text-left"
    >
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-4">
        <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center shrink-0 border border-border-subtle">
          {headerIcon || getIcon()}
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

      <div className="flex justify-end mt-6 pt-4 border-t border-border-subtle/50">
        <button
          type="button"
          onClick={onClose}
          className="w-full sm:w-auto px-5 py-2 rounded-full bg-text-primary text-bg-base text-xs uppercase tracking-wider font-medium hover:opacity-90 transition-all cursor-pointer"
        >
          {buttonText}
        </button>
      </div>
    </Dialog>
  );
}
