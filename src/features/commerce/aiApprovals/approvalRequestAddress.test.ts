import { approvalAddressPayload, type ApprovalAddressDraft } from './approvalRequestAddress';

const address: ApprovalAddressDraft = {
  label: 'Home',
  contactName: 'Customer',
  line1: '123 Main Road',
  line2: '',
  city: 'Delhi',
  state: 'Delhi',
  pincode: '110001',
};

test('saves a new address through the existing merchant-owned address contract', () => {
  expect(approvalAddressPayload(address)).toEqual({
    label: 'Home',
    contact_name: 'Customer',
    line1: '123 Main Road',
    line2: '',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110001',
    source: 'THIS_TAILOR',
    added_by: 'FIZA',
    is_default: false,
  });
});

test('rejects missing street and invalid India PIN before any backend write', () => {
  expect(() => approvalAddressPayload({ ...address, line1: ' ' })).toThrow(/street/);
  expect(() => approvalAddressPayload({ ...address, pincode: '12345' })).toThrow(/PIN/);
  expect(() => approvalAddressPayload({ ...address, pincode: '02139' })).toThrow(/PIN/);
});

test('trims address fields and rejects oversized user inputs', () => {
  expect(approvalAddressPayload({ ...address, city: ' Delhi ' }).city).toBe('Delhi');
  expect(() => approvalAddressPayload({ ...address, label: 'x'.repeat(201) })).toThrow(
    /200 characters/
  );
});
