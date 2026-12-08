import { publicShareSignupHref, verifiedPublicShareReturn } from './publicShareAuth';
import { canonicalFizaShareLink } from './publicShareLinks';

describe('Fiza public-share signup and links', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('preserves a review permalink and its query after WhatsApp signup', () => {
    window.history.replaceState(null, '', '/reviews/9?source=whatsapp');
    const signInHref = publicShareSignupHref();
    window.history.replaceState(null, '', signInHref);
    expect(verifiedPublicShareReturn()).toBe('/reviews/9?source=whatsapp');
  });

  it('rejects external and private post-login redirects', () => {
    window.history.replaceState(null, '', '/?fiza_return=%2F%2Fevil.example');
    expect(verifiedPublicShareReturn()).toBeNull();

    window.history.replaceState(null, '', '/?fiza_return=%2Fprofile');
    expect(verifiedPublicShareReturn()).toBeNull();

    window.history.replaceState(null, '', '/?fiza_return=https%3A%2F%2Fevil.example');
    expect(verifiedPublicShareReturn()).toBeNull();
  });

  it('preserves existing Collective and merchant identifiers on the current host', () => {
    expect(canonicalFizaShareLink('https://app.fizaai.com/collective/post-123')).toBe(
      window.location.origin + '/collective/post-123'
    );
    expect(canonicalFizaShareLink('https://fizaai.com/designer/diamondjewellery')).toBe(
      window.location.origin + '/designer/diamondjewellery'
    );
  });

  it('never produces raw media, unknown hosts or private storage share links', () => {
    expect(() => canonicalFizaShareLink('https://s3.amazonaws.com/key/image.jpg')).toThrow();
    expect(() => canonicalFizaShareLink('https://app.fizaai.com/uploads/photo.png')).toThrow();
  });
});
