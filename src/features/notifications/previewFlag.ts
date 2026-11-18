/** docs/fiza-marketplace-notification-preview-v1.md
 * Preview-only feature gate. Defaults OFF in all existing builds.
 */
export const isMarketplaceNotificationsPreviewEnabled = (): boolean =>
  process.env.REACT_APP_FIZA_MARKETPLACE_INBOX_ENABLED === 'true';
