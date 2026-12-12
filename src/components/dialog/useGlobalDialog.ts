import { type ReactNode } from 'react';
import { create } from 'zustand';

interface ConfirmOptions {
  title?: string;
  message: string | ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
}

interface AlertOptions {
  title?: string;
  message: string | ReactNode;
  buttonText?: string;
  variant?: 'info' | 'success' | 'warning' | 'error';
}

interface PromptOptions {
  title?: string;
  message?: string | ReactNode;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

interface GlobalDialogState {
  // Confirm state
  confirmOpen: boolean;
  confirmOptions: ConfirmOptions;
  confirmResolver: ((value: boolean) => void) | null;

  // Alert state
  alertOpen: boolean;
  alertOptions: AlertOptions;
  alertResolver: (() => void) | null;

  // Prompt state
  promptOpen: boolean;
  promptOptions: PromptOptions;
  promptResolver: ((value: string | null) => void) | null;

  // Actions
  showConfirm: (options: ConfirmOptions) => Promise<boolean>;
  closeConfirm: (result: boolean) => void;

  showAlert: (options: AlertOptions) => Promise<void>;
  closeAlert: () => void;

  showPrompt: (options: PromptOptions) => Promise<string | null>;
  closePrompt: (result: string | null) => void;
}

export const useGlobalDialogStore = create<GlobalDialogState>((set, get) => ({
  confirmOpen: false,
  confirmOptions: { message: '' },
  confirmResolver: null,

  alertOpen: false,
  alertOptions: { message: '' },
  alertResolver: null,

  promptOpen: false,
  promptOptions: {},
  promptResolver: null,

  showConfirm: (options) => {
    return new Promise<boolean>((resolve) => {
      set({
        confirmOpen: true,
        confirmOptions: options,
        confirmResolver: resolve,
      });
    });
  },

  closeConfirm: (result) => {
    const { confirmResolver } = get();
    if (confirmResolver) {
      confirmResolver(result);
    }
    set({ confirmOpen: false, confirmResolver: null });
  },

  showAlert: (options) => {
    return new Promise<void>((resolve) => {
      set({
        alertOpen: true,
        alertOptions: options,
        alertResolver: resolve,
      });
    });
  },

  closeAlert: () => {
    const { alertResolver } = get();
    if (alertResolver) {
      alertResolver();
    }
    set({ alertOpen: false, alertResolver: null });
  },

  showPrompt: (options) => {
    return new Promise<string | null>((resolve) => {
      set({
        promptOpen: true,
        promptOptions: options,
        promptResolver: resolve,
      });
    });
  },

  closePrompt: (result) => {
    const { promptResolver } = get();
    if (promptResolver) {
      promptResolver(result);
    }
    set({ promptOpen: false, promptResolver: null });
  },
}));

// Convenience standalone exports
export const showConfirm = (options: ConfirmOptions) => useGlobalDialogStore.getState().showConfirm(options);
export const showAlert = (options: AlertOptions) => useGlobalDialogStore.getState().showAlert(options);
export const showPrompt = (options: PromptOptions) => useGlobalDialogStore.getState().showPrompt(options);
