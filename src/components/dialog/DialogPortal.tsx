import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export interface DialogPortalProps {
  children: React.ReactNode;
  containerId?: string;
}

export function DialogPortal({ children, containerId = 'dialog-portal-root' }: DialogPortalProps) {
  const [mounted, setMounted] = useState(false);
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let el = document.getElementById(containerId);
    if (!el) {
      el = document.createElement('div');
      el.id = containerId;
      el.className = 'imuse-dialog-portal-container';
      document.body.appendChild(el);
    }
    setContainer(el);
    setMounted(true);

    return () => {
      // Clean up empty portal roots if needed
      if (el && el.childElementCount === 0 && el.parentNode) {
        // Keep portal root element for performance re-use
      }
    };
  }, [containerId]);

  if (!mounted || !container) {
    return null;
  }

  return createPortal(children, container);
}
