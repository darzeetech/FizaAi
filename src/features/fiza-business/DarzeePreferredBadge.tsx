import React from 'react';
import { FaCheckCircle } from 'react-icons/fa';

/** docs/fiza-darzee-preferred-discovery-qa-v1.md: connection status, not KYC. */
export default function DarzeePreferredBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="Darzee Preferred: online payment connection configured. Available payment methods are confirmed at checkout."
      aria-label="Darzee Preferred business"
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D6CAE3] bg-[#F4EDF8] font-extrabold text-[#5F3055] ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
    >
      <FaCheckCircle size={compact ? 10 : 12} aria-hidden="true" />
      Darzee Preferred
    </span>
  );
}
