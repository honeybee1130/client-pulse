'use client';

import { motion } from 'framer-motion';

interface ProgressBarProps {
  current: number;
  max: number;
}

export default function ProgressBar({ current, max }: ProgressBarProps) {
  const percentage = Math.min(Math.max((current / max) * 100, 20), 100); // Start at 20% minimum
  
  return (
    <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
      <motion.div
        className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400"
        initial={{ width: '20%' }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
  );
}
