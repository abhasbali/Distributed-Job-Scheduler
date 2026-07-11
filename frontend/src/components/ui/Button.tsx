'use client';

import { motion } from 'framer-motion';
import clsx from 'clsx';
import { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
}

export function Button({ variant = 'primary', className, children, ...props }: ButtonProps) {
  const styles = {
    primary:
      'bg-gradient-to-r from-neon-violet to-neon-cyan text-white shadow-glow-violet hover:brightness-110',
    ghost: 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10',
    danger: 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30',
  }[variant];

  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      whileHover={{ scale: 1.02 }}
      className={clsx('px-4 py-2 rounded-xl font-medium text-sm transition-colors', styles, className)}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}
