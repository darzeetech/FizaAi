export type FizaCustomerIdentity = {
  /**
   * Stable Fiza/global user identifier when the backend exposes one.
   * Do not substitute a Darzee merchant customer id here.
   */
  fizaUserId?: string | number | null;
  verifiedMobile: string;
};

export type MerchantCustomerLink = {
  boutiqueId: number;
  customerId: number;
  verifiedMobile: string;
};

/**
 * One Fiza person may have a different Darzee customerId for every boutique.
 */
export type MerchantCustomerDirectory = Record<string, MerchantCustomerLink>;
