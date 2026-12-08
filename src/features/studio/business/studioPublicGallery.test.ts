import {
  saveStudioExtraView,
  selectStudioViewVersion,
  selectedPublicViewIds,
} from './studioGeneratedViews';

describe('Finalized Fiza Studio gallery', () => {
  const root = 3181;
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.setItem('userToken', 'gallery-unit-test-session');
  });
  afterEach(() => {
    window.sessionStorage.clear();
    window.localStorage.removeItem('userToken');
  });

  it('returns a single explicitly selected version for each angle and piece', () => {
    saveStudioExtraView(root, {
      id: '3182',
      viewKey: 'back',
      label: 'Back',
      imageUrl: 'https://cdn.example.test/back1.jpg',
    });
    saveStudioExtraView(root, {
      id: '3183',
      viewKey: 'back',
      label: 'Back',
      imageUrl: 'https://cdn.example.test/back2.jpg',
    });
    saveStudioExtraView(root, {
      id: '3184',
      viewKey: 'piece:pants',
      label: 'Women Pants',
      imageUrl: 'https://cdn.example.test/pants.jpg',
    });
    selectStudioViewVersion(root, 'back', '3182');

    expect(selectedPublicViewIds(root)).toEqual([3182, 3184]);
  });

  it('does not publish missing or invalid root IDs', () => {
    expect(selectedPublicViewIds(0)).toEqual([]);
  });
});
