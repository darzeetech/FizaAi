import React from 'react';
import verified from '../../assets/icons/verified.png';

type Props = {
  size?: number;
  className?: string;
};

/**
 * Blue trust tick used only for business identities.
 * It currently maps to the backend's active-subscription business signal and
 * should not be described as KYC/legal verification.
 */
export default function TrustedBusinessBadge({ size = 14, className = '' }: Props) {
  return (
    <img
      src={verified}
      alt="Trusted Darzee business"
      title="Trusted Darzee business"
      width={size}
      height={size}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
