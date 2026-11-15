/**
 * Shared sizing for Collective's media-first feed (All, AI, Brought to Life,
 * published shoppable catalog posts). Keep the Shop marketplace grid separate.
 *
 * Tailwind classes must remain literal in source so the JIT scanner detects
 * them. Avoid separate arbitrary widths/heights in the post components.
 */
export const collectiveFeedCardWidth = 'mx-auto w-full max-w-full md:max-w-[760px]';

/** Main AI/design image: full outfit contained, controls beneath it. */
export const collectiveDesignMediaHeight = 'h-[min(68dvh,580px)] md:h-[min(62dvh,540px)]';

/** Catalog image in All: slightly shorter than a design, same card width. */
export const collectiveCatalogMediaHeight = 'h-[min(60dvh,500px)] md:h-[min(54dvh,460px)]';

/** A missing photo must not reserve an entire feed-screen of grey. */
export const collectiveUnavailableMediaHeight = 'h-[min(25dvh,200px)] md:h-[240px]';
