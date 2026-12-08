import { addressDisplayLines, uniqueDisplayAddresses } from './addressPresentation';
import type { ConsumerAddress } from './api';

const first: ConsumerAddress = {
  id: 10,
  label: 'Home',
  contact_name: 'Customer A',
  business: { boutique_id: 12, name: 'Boutique A', username: 'boutique-a' },
  line1: '398 Broadway Apt 1A',
  line2: '',
  city: 'Somerville',
  state: 'Massachusetts',
  pincode: '02145',
  country: 'USA',
  source: 'storefront',
  usable_for_checkout: true,
};

describe('Fiza customer address presentation', () => {
  it('does not repeat a city and postal code already in merchant freeform line', () => {
    const address: ConsumerAddress = {
      ...first,
      line1: 'Engineers Enclave, Patiala Punjab 147001 India',
      city: 'Patiala',
      state: 'Punjab',
      pincode: '147001',
      country: 'India',
    };
    expect(addressDisplayLines(address)).toEqual([address.line1!]);
  });
  it('keeps address lines and separate location visible when not already present', () => {
    expect(addressDisplayLines(first)).toEqual([
      '398 Broadway Apt 1A',
      'Somerville, Massachusetts, 02145',
      'USA',
    ]);
  });
  it('collapses only normalized duplicates for the same merchant and recipient', () => {
    const dup: ConsumerAddress = { ...first, id: 11, line1: '398  Broadway apt 1a' };
    const anotherMerchant: ConsumerAddress = {
      ...first,
      id: 22,
      business: { boutique_id: 13, username: 'boutique-b', name: 'Boutique B' },
    };
    const anotherRecipient: ConsumerAddress = { ...first, id: 33, contact_name: 'Customer B' };
    const output = uniqueDisplayAddresses([first, dup, anotherMerchant, anotherRecipient]);
    expect(output).toHaveLength(3);
    expect(output.filter((x) => x.business?.boutique_id === 12)).toHaveLength(2);
  });
  it('prefers a checkout-usable address to a duplicate merchant-only profile address', () => {
    const history = {
      ...first,
      id: null,
      source: 'darzee_customer_profile',
      usable_for_checkout: false,
    };
    const result = uniqueDisplayAddresses([history, first]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(10);
  });
});
