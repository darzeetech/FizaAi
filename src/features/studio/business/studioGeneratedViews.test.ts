import { api } from '../../../utils/apiRequest';
import {
  createViewEditBody,
  defaultViewRequests,
  readStudioExtraViews,
  readStudioViewGroups,
  saveStudioExtraView,
  selectStudioViewVersion,
  syncStudioViewsFromBackend,
} from './studioGeneratedViews';

describe('Paid Fiza Studio view generation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('preserves the original merchant, recipe and provenance', () => {
    const original = {
      businessStudio: { schema: 1, username: 'originalshop', serviceId: 25 },
      selectedOutfit: 'Suit',
      specialInstructions: 'Navy outfit, brown dupatta.',
    };
    const request = defaultViewRequests()[1];
    const output = createViewEditBody(original, 'https://example.com/main.jpg', request);
    const payload = JSON.parse(output.data);
    expect(output.topFebric).toBe('https://example.com/main.jpg');
    expect(payload.businessStudio.username).toBe('originalshop');
    expect(payload.businessStudio.serviceId).toBe(25);
    expect(payload.studioView).toEqual({ schema: 1, key: 'back', label: 'Back' });
    expect(payload.specialInstructions).toContain('same main design');
    expect(payload.specialInstructions).toContain('back, full view');
  });

  it('rejects an invalid master image and does not generate an artificial URL', () => {
    expect(() =>
      createViewEditBody({}, 'http://example.com/insecure.png', defaultViewRequests()[0])
    ).toThrow();
    expect(() =>
      createViewEditBody('not json', 'https://example.com/design.jpg', defaultViewRequests()[0])
    ).toThrow();
  });

  it('offers real merchant piece names after the four camera angles', () => {
    const result = defaultViewRequests([
      { id: '4', name: 'Blazer' },
      { id: '7', name: 'Waistcoat' },
    ]);
    expect(result.map((item) => item.label)).toEqual([
      'Front',
      'Back',
      'Left side',
      'Right side',
      'Blazer',
      'Waistcoat',
    ]);
    expect(result[4].pieceId).toBe('4');
  });

  it('selects older Back versions without changing selected Left and Front versions', () => {
    window.localStorage.setItem('userToken', 'test-account-token');
    const makeView = (id: number, viewKey: string, label: string) => ({
      id: String(id),
      viewKey,
      label,
      imageUrl: `https://cdn.example.test/${id}.jpg`,
    });
    saveStudioExtraView(50, makeView(100, 'back', 'Back'));
    saveStudioExtraView(50, makeView(101, 'left', 'Left side'));
    saveStudioExtraView(50, makeView(102, 'back', 'Back'));
    selectStudioViewVersion(50, 'back', '100');
    expect(
      readStudioViewGroups(50)
        .find((group) => group.key === 'back')
        ?.versions.map((version) => version.ordinal)
    ).toEqual([1, 2]);
    expect(readStudioExtraViews(50).find((view) => view.viewKey === 'back')?.id).toBe('100');
    expect(readStudioExtraViews(50).find((view) => view.viewKey === 'left')?.id).toBe('101');
  });

  it('hydrates backend child versions without replacing the selected older angle', async () => {
    window.localStorage.setItem('userToken', 'test-account-token');
    saveStudioExtraView(50, {
      id: '100',
      viewKey: 'back',
      label: 'Back',
      imageUrl: 'https://cdn.example.test/100.jpg',
    });
    saveStudioExtraView(50, {
      id: '102',
      viewKey: 'back',
      label: 'Back',
      imageUrl: 'https://cdn.example.test/102.jpg',
    });
    selectStudioViewVersion(50, 'back', '100');
    jest.spyOn(api, 'getRequest').mockResolvedValue({
      status: true,
      data: {
        content: [
          {
            id: 100,
            parentId: 50,
            imageUrl: 'https://cdn.example.test/100.jpg',
            data: JSON.stringify({ studioView: { schema: 1, key: 'back', label: 'Back' } }),
          },
          {
            id: 102,
            parentId: 50,
            imageUrl: 'https://cdn.example.test/102.jpg',
            data: JSON.stringify({ studioView: { schema: 1, key: 'back', label: 'Back' } }),
          },
          {
            id: 103,
            parentId: 50,
            imageUrl: 'https://cdn.example.test/103.jpg',
            data: JSON.stringify({ studioView: { schema: 1, key: 'back', label: 'Back' } }),
          },
        ],
        totalPages: 1,
      },
    } as any);
    await syncStudioViewsFromBackend(50);
    expect(readStudioViewGroups(50).find((group) => group.key === 'back')?.versions).toHaveLength(
      3
    );
    expect(readStudioExtraViews(50).find((view) => view.viewKey === 'back')?.id).toBe('100');
    selectStudioViewVersion(50, 'back', '103');
    expect(readStudioExtraViews(50).find((view) => view.viewKey === 'back')?.id).toBe('103');
  });

  it('creates a true side edit of a non-fashion subject and carries optional instructions', () => {
    const data = {
      selectedOutfit: '6 Seater Dining Table',
      businessStudio: {
        schema: 1,
        serviceName: '6 Seater Dining Table',
        serviceCategory: 'Furniture',
        pieceNames: ['Tabletop', 'Legs'],
      },
      specialInstructions: 'Walnut tabletop and steel legs.',
    };
    const left = createViewEditBody(data, 'https://example.com/table.jpg', {
      ...defaultViewRequests()[2],
      userInstructions: 'Focus on the joints between the legs and the top.',
    });
    const payload = JSON.parse(left.data);
    expect(payload.specialInstructions).toContain('True 90° LEFT side profile');
    expect(payload.specialInstructions).toContain('Furniture');
    expect(payload.specialInstructions).toContain('Focus on the joints');
    expect(payload.specialInstructions).toContain('without cropping');
    expect(left.topFebric).toBe('https://example.com/table.jpg');
    const piece = createViewEditBody(data, 'https://example.com/table.jpg', {
      key: 'piece:tabletop',
      label: 'Tabletop',
      pieceId: 'tabletop',
      instruction: 'Show only the tabletop.',
      userInstructions: 'Show walnut edge grain.',
    });
    expect(JSON.parse(piece.data).specialInstructions).toContain('COMPONENT ONLY');
    expect(JSON.parse(piece.data).specialInstructions).toContain('Tabletop');
    expect(JSON.parse(piece.data).specialInstructions).toContain('Show walnut edge grain');
  });

  it('never shows cached images from another signed-in account', () => {
    window.localStorage.setItem('userToken', 'user-one-token');
    saveStudioExtraView(50, {
      id: '100',
      viewKey: 'back',
      label: 'Back',
      imageUrl: 'https://cdn.example.test/100.jpg',
    });
    window.localStorage.setItem('userToken', 'user-two-token');
    expect(readStudioViewGroups(50)).toEqual([]);
  });
});
