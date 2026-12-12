import React, { useState, useEffect, useRef } from 'react';
import { HelpCircle, Edit3 } from 'lucide-react';
import { Dialog } from './Dialog';

export interface PromptDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  title?: string;
  message?: React.ReactNode;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

export function PromptDialog({
  isOpen,
  onClose,
  onSubmit,
  title = 'Enter Value',
  message,
  defaultValue = '',
  placeholder = '',
  confirmText = 'Submit',
  cancelText = 'Cancel',
}: PromptDialogProps) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen, defaultValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSubmit(value.trim());
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="compact"
      title={title}
      headerIcon={<Edit3 className="w-4 h-4 text-accent-primary" />}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && (
          <p className="text-xs text-text-secondary leading-relaxed font-light">
            {message}
          </p>
        )}

        <div>
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="w-full h-11 px-4 rounded-xl bg-surface border border-border-subtle focus:border-accent-primary text-sm text-text-primary outline-none transition-all placeholder:text-text-muted/60"
            required
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-4 border-t border-border-subtle/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-border-subtle text-xs text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full bg-text-primary text-bg-base text-xs uppercase tracking-wider font-medium hover:opacity-90 transition-all cursor-pointer"
          >
            {confirmText}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
