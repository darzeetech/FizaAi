/**
 * docs/fiza-ai-approval-delivery-address-v1.md
 * Customer address input is saved using the existing merchant-scoped
 * customer commerce endpoint. A browser-entered PIN is NEVER the approved
 * courier rate and is NEVER embedded in the signed AI approval payload.
 */
export type ApprovalAddressDraft = {
  label: string;
  contactName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
};

export function approvalAddressPayload(input: ApprovalAddressDraft) {
  const label = input.label.trim();
  const line1 = input.line1.trim();
  const city = input.city.trim();
  const state = input.state.trim();
  const pincode = input.pincode.trim();

  if (!label || !line1 || !city || !state || !/^[0-9]{6}$/.test(pincode)) {
    throw new Error('Enter an address label, street, city, state and valid 6-digit India PIN.');
  }

  if (
    [label, line1, city, state, input.line2, input.contactName].some(
      (value) => value.trim().length > 200
    )
  ) {
    throw new Error('Address fields must be 200 characters or fewer.');
  }

  return {
    label,
    contact_name: input.contactName.trim() || null,
    line1,
    line2: input.line2.trim(),
    city,
    state,
    pincode,
    source: 'THIS_TAILOR' as const,
    added_by: 'FIZA',
    is_default: false,
  };
}
