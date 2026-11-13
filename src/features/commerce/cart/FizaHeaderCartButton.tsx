import { FaShoppingBag } from 'react-icons/fa';
import { useFizaCart } from './FizaCartContext';

/** docs/fiza-web-fcm-qa-mobile-v1.md: compact mobile cart keeps the Studio header in bounds. */
export default function FizaHeaderCartButton({ compact = false }: { compact?: boolean }) {
  const { itemCount, openCart } = useFizaCart();

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open Fiza cart with ${itemCount} items`}
      className={`inline-flex shrink-0 items-center justify-center self-center rounded-xl border border-[#E9DDEA] bg-white text-xs font-bold text-[#5F3055] hover:bg-[#F8F2F9] ${
        compact
          ? 'relative h-9 w-9 p-1'
          : 'static h-10 min-h-10 gap-1.5 px-2.5 py-2 align-middle'
      }`}
    >
      <FaShoppingBag aria-hidden="true" />
      {compact ? (
        <span
          className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-[#5F3055] px-1 text-[10px] leading-4 text-white"
          aria-hidden="true"
        >
          {itemCount}
        </span>
      ) : (
        <>
          <span className="hidden sm:inline">Cart</span>
          <span
            className="grid min-w-5 place-items-center rounded-full bg-[#5F3055] px-1.5 py-0.5 text-[10px] text-white"
            aria-hidden="true"
          >
            {itemCount}
          </span>
        </>
      )}
    </button>
  );
}
