import { api } from '../../../utils/apiRequest';
import { selectedPublicViewIds } from './studioGeneratedViews';

/**
 * STUDIO_FINALIZED_PUBLIC_GALLERY_QA.md
 * Only explicit Share, Publish or Update Public Gallery calls this.
 * Never calls image generation or charges Fiza Coins.
 */
export async function saveStudioPublicGallery(
  rootId: number,
  selectedIds = selectedPublicViewIds(rootId)
): Promise<void> {
  if (!Number.isSafeInteger(rootId) || rootId <= 0) {
    throw new Error('Save the main design before publishing its views.');
  }

  const validIds = selectedIds.filter((id) => Number.isSafeInteger(id) && id > 0);

  if (validIds.length !== selectedIds.length || validIds.length > 24) {
    throw new Error('The finalized gallery selection is invalid.');
  }

  const response = await api.putRequest('fiza/image/finalized_gallery', {
    imageVersionId: rootId,
    selectedImageVersionIds: validIds,
  });

  if (!response?.status) {
    throw new Error(response?.message || 'Could not save finalized gallery.');
  }
}
