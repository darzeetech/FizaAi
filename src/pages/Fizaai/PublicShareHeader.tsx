import { Link } from 'react-router-dom';

import { publicShareSignupHref } from './publicShareAuth';

/**
 * docs/fiza-public-share-navigation-qa-20261118.md:
 * All public links use a recognizable Fiza AI header and the live WhatsApp OTP
 * signup, not legacy Firebase screens or a new sign-in implementation.
 */
export default function PublicShareHeader({ section = 'Shared with you' }: { section?: string }) {
  const signedIn =
    typeof window !== 'undefined' &&
    Boolean(window.localStorage.getItem('userToken') || window.localStorage.getItem('token'));

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E6DEE9] bg-white/95 px-4 py-3 text-[#302339] backdrop-blur-xl md:px-8">
      <nav
        aria-label="Fiza AI shared page"
        className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="flex shrink-0 items-center gap-2 font-extrabold text-[#2C2132]">
            <span
              className="grid h-9 w-9 place-items-center rounded-xl bg-[#5F3055] text-xl text-white"
              aria-hidden="true"
            >
              ✦
            </span>
            <span>Fiza AI</span>
          </Link>
          <span className="hidden h-6 w-px bg-[#E7DFE9] md:block" aria-hidden="true" />
          <span className="truncate text-xs font-semibold text-[#7D6F81] md:text-sm">
            {section}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/"
            className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-[#5F3055] hover:bg-[#F5EFF6] sm:block"
          >
            Explore
          </Link>
          <a
            href={signedIn ? '/' : publicShareSignupHref()}
            className="rounded-xl bg-[#5F3055] px-3 py-2 text-xs font-bold text-white hover:bg-[#4F2945] md:text-sm"
          >
            {signedIn ? 'Open Fiza AI' : 'Sign in / Sign up'}
          </a>
        </div>
      </nav>
    </header>
  );
}
