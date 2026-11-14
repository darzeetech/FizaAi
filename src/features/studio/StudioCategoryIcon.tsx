import React from 'react';
import {
  FaChair,
  FaGem,
  FaHome,
  FaMagic,
  FaMugHot,
  FaShoppingBag,
  FaTshirt,
} from 'react-icons/fa';
import type { StudioIconKey } from './catalog';

type Props = {
  iconKey: StudioIconKey;
  size?: number;
  className?: string;
};

export default function StudioCategoryIcon({ iconKey, size = 22, className = '' }: Props) {
  const common = { size, className, 'aria-hidden': true } as const;

  switch (iconKey) {
    case 'fashion':
      return <FaTshirt {...common} />;
    case 'furniture':
      return <FaChair {...common} />;
    case 'pottery':
      return <FaMugHot {...common} />;
    case 'jewelry':
      return <FaGem {...common} />;
    case 'home-decor':
      return <FaHome {...common} />;
    case 'accessories':
      return <FaShoppingBag {...common} />;
    default:
      return <FaMagic {...common} />;
  }
}
