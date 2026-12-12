import React from 'react';
import { useGlobalDialogStore } from './useGlobalDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { AlertDialog } from './AlertDialog';
import { PromptDialog } from './PromptDialog';

export function GlobalDialogContainer() {
  const {
    confirmOpen,
    confirmOptions,
    closeConfirm,
    alertOpen,
    alertOptions,
    closeAlert,
    promptOpen,
    promptOptions,
    closePrompt,
  } = useGlobalDialogStore();

  return (
    <>
      {/* Global Confirm Modal */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => closeConfirm(false)}
        onConfirm={() => closeConfirm(true)}
        title={confirmOptions.title}
        message={confirmOptions.message}
        confirmText={confirmOptions.confirmText}
        cancelText={confirmOptions.cancelText}
        variant={confirmOptions.variant}
      />

      {/* Global Alert Modal */}
      <AlertDialog
        isOpen={alertOpen}
        onClose={closeAlert}
        title={alertOptions.title}
        message={alertOptions.message}
        buttonText={alertOptions.buttonText}
        variant={alertOptions.variant}
      />

      {/* Global Prompt Modal */}
      <PromptDialog
        isOpen={promptOpen}
        onClose={() => closePrompt(null)}
        onSubmit={(val) => closePrompt(val)}
        title={promptOptions.title}
        message={promptOptions.message}
        defaultValue={promptOptions.defaultValue}
        placeholder={promptOptions.placeholder}
        confirmText={promptOptions.confirmText}
        cancelText={promptOptions.cancelText}
      />
    </>
  );
}
