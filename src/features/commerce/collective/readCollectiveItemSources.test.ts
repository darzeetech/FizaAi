import { getPublicCommerce } from '../api/publicCommerceRead';
import { readCollectiveItemSources } from './readCollectiveItemSources';

jest.mock('../api/publicCommerceRead');

const read = getPublicCommerce as jest.Mock;

beforeEach(() => {
  read.mockReset();
});

test('starts exact item detail before the merchant profile resolves', async () => {
  let release!: (value: { username: string }) => void;
  const profile = jest.fn(
    () => new Promise<{ username: string }>((resolve) => (release = resolve))
  );
  const detail = { status: true, data: { id: 17 }, message: '' };
  read.mockResolvedValue(detail);

  const opening = readCollectiveItemSources('diamond', 17, 'product', profile);

  expect(profile).toHaveBeenCalledWith('diamond');
  expect(read).toHaveBeenCalledWith('public/commerce/diamond/products/17?channel=COLLECTIVE');
  release({ username: 'diamond' });
  await expect(opening).resolves.toEqual([{ username: 'diamond' }, detail]);
});

test('uses the exact service route and requires a successful public profile', async () => {
  const profile = jest.fn().mockRejectedValue(new Error('Merchant unavailable'));
  read.mockResolvedValue({ status: true, data: { id: 23 }, message: '' });

  await expect(readCollectiveItemSources('other', 23, 'service', profile)).rejects.toThrow(
    'Merchant unavailable'
  );
  expect(read).toHaveBeenCalledWith('public/commerce/other/services/23?channel=COLLECTIVE');
});

test('does not substitute a catalogue summary for failed item details', async () => {
  const profile = jest.fn().mockResolvedValue({ username: 'diamond' });
  read.mockRejectedValue(new Error('Item unavailable'));

  await expect(readCollectiveItemSources('diamond', 17, 'product', profile)).rejects.toThrow(
    'Item unavailable'
  );
  expect(read).toHaveBeenCalledTimes(1);
});
