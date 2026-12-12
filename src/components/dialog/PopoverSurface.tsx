import React, { forwardRef, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import clsx from 'clsx';
import { useSettingsStore } from '../../store/useSettingsStore';

export interface PopoverSurfaceProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  className?: string;
  elevation?: 'subtle' | 'standard' | 'elevated';
}

export const PopoverSurface = forwardRef<HTMLDivElement, PopoverSurfaceProps>(function PopoverSurface(
  { children, className, elevation = 'standard', ...props },
  ref
) {
  const { motion: motionSetting } = useSettingsStore();
  const isReducedMotion = motionSetting === 'reduced' || motionSetting === 'static';

  return (
    <motion.div
      ref={ref}
      initial={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
      transition={{ duration: isReducedMotion ? 0.05 : 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={clsx(
        'popover-surface z-50 overflow-hidden',
        elevation === 'elevated' && 'shadow-2xl',
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
});
