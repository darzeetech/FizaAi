import React from 'react';
import { motion } from 'framer-motion';

type GlassMediaLoaderProps = {
  className?: string;
};

const GlassMediaLoader: React.FC<GlassMediaLoaderProps> = ({ className = '' }) => (
  <div
    className={`pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#EAE4EE] via-[#F7F3F8] to-[#EDE7F1] ${className}`}
    aria-hidden="true"
  >
    <div className="absolute inset-0 bg-white/25 backdrop-blur-[2px]" />
    <div className="absolute inset-x-[10%] top-[16%] h-[44%] rounded-full bg-white/20 blur-2xl" />
    <motion.div
      className="absolute -inset-y-8 w-[46%] rotate-[12deg] bg-gradient-to-r from-transparent via-white/55 to-transparent blur-xl"
      initial={{ x: '-140%', opacity: 0 }}
      animate={{ x: ['-140%', '260%'], opacity: [0, 0.8, 0] }}
      transition={{
        duration: 1.35,
        ease: 'easeInOut',
        repeat: Infinity,
        repeatDelay: 0.12,
      }}
    />
    <motion.div
      className="absolute inset-x-[18%] bottom-[14%] h-1.5 rounded-full bg-white/35 blur-sm"
      animate={{ opacity: [0.25, 0.55, 0.25] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
    />
  </div>
);

export default React.memo(GlassMediaLoader);
