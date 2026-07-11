'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';
import { ReactNode } from 'react';

export function GlassCard({
  children,
  className,
  glow,
  hover = true,
}: {
  children: ReactNode;
  className?: string;
  glow?: 'violet' | 'cyan' | 'pink' | 'none';
  hover?: boolean;
}) {
  const glowClass =
    glow === 'violet' ? 'shadow-glow-violet' : glow === 'cyan' ? 'shadow-glow-cyan' : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      whileHover={hover ? { y: -4 } : undefined}
      className={clsx(
        'glass rounded-2xl shadow-glass p-6 transition-shadow duration-300',
        glowClass,
        className,
      )}
    >
      {children}
    </motion.div>
  );
}
