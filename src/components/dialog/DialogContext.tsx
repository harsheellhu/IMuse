import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';

export interface DialogStackItem {
  id: string;
  onClose?: () => void;
  dismissOnEscape?: boolean;
}

interface DialogContextValue {
  stack: DialogStackItem[];
  pushDialog: (item: DialogStackItem) => void;
  popDialog: (id: string) => void;
  isTopDialog: (id: string) => boolean;
  getDialogDepth: (id: string) => number;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<DialogStackItem[]>([]);

  const pushDialog = useCallback((item: DialogStackItem) => {
    setStack((prev) => {
      // Avoid duplicate pushes
      if (prev.some((d) => d.id === item.id)) return prev;
      return [...prev, item];
    });
  }, []);

  const popDialog = useCallback((id: string) => {
    setStack((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const isTopDialog = useCallback(
    (id: string) => {
      if (stack.length === 0) return false;
      return stack[stack.length - 1].id === id;
    },
    [stack]
  );

  const getDialogDepth = useCallback(
    (id: string) => {
      const idx = stack.findIndex((d) => d.id === id);
      if (idx === -1) return 0;
      // 0 means topmost, 1 means one behind topmost, etc.
      return stack.length - 1 - idx;
    },
    [stack]
  );

  // Global Escape key listener: only dismisses topmost dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack.length > 0) {
        const topDialog = stack[stack.length - 1];
        if (topDialog && topDialog.dismissOnEscape !== false && topDialog.onClose) {
          e.preventDefault();
          e.stopPropagation();
          topDialog.onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [stack]);

  return (
    <DialogContext.Provider
      value={{
        stack,
        pushDialog,
        popDialog,
        isTopDialog,
        getDialogDepth,
      }}
    >
      {children}
    </DialogContext.Provider>
  );
}

export function useDialogStack() {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    // Graceful fallback if used outside Provider
    return {
      stack: [],
      pushDialog: () => {},
      popDialog: () => {},
      isTopDialog: () => true,
      getDialogDepth: () => 0,
    };
  }
  return ctx;
}
