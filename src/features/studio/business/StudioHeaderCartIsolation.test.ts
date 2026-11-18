import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * docs/fiza-studio-header-cart-position-qa-v1.md:
 * Studio must not inject global CSS that moves the shared header shopping bag.
 * The previous :has() rule moved the desktop cart up and the mobile cart offscreen.
 */
describe('Business Studio shared header isolation', () => {
  it('never positions the shared cart button from Studio styles', () => {
    const source = readFileSync(join(__dirname, 'BusinessAIStudio.tsx'), 'utf8');

    expect(source).not.toMatch(
      /body:has\(\[data-fiza-business-studio\]\)[^\n]*button\[aria-label\^="Open Fiza cart"\]/
    );
  });
});
