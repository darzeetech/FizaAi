import { FaShoppingBag } from 'react-icons/fa';
import { useFizaCart } from './FizaCartContext';

/** Always visible in Fiza navigation; counts update with the real shared cart. */
export default function FizaHeaderCartButton() {
  const { itemCount, openCart } = useFizaCart();
  return (
    <button type="button" onClick={openCart}
      aria-label={`Open Fiza cart with ${itemCount} items`}
      className="relative inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E9DDEA] bg-white px-2.5 py-2 text-xs font-bold text-[#5F3055] hover:bg-[#F8F2F9]">
      <FaShoppingBag aria-hidden="true" />
      <span className="hidden sm:inline">Cart</span>
      <span className="grid min-w-5 place-items-center rounded-full bg-[#5F3055] px-1.5 py-0.5 text-[10px] text-white"
        aria-hidden="true">{itemCount}</span>
    </button>
  );
}
