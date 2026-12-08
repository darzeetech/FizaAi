/**
 * Client-only item image reference for the shopping prototype.
 *
 * The Darzee customer checkout API does not currently accept image attachments.
 * Keep this bounded display thumbnail in the cart's session-scoped snapshot,
 * never in a payment/checkout payload or auth-bearing request.
 */
const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 260_000;

export function isSafeUploadedItemImage(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value) &&
    value.length <= MAX_DATA_URL_LENGTH
  );
}

export async function prepareItemImageReference(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Upload a JPG, PNG or WebP image.');
  }

  if (!file.size || file.size > MAX_SOURCE_BYTES) {
    throw new Error('Choose an image smaller than 8 MB.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const source = new Image();
      source.onload = () => resolve(source);
      source.onerror = () => reject(new Error('This image could not be opened.'));
      source.src = objectUrl;
    });
    const sourceSize = Math.max(image.naturalWidth, image.naturalHeight);

    if (!sourceSize) {
      throw new Error('This image has no usable dimensions.');
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.');
    }
    for (const maxSide of [760, 600, 480, 360]) {
      const ratio = Math.min(1, maxSide / sourceSize);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const output = canvas.toDataURL('image/jpeg', 0.68);

      if (isSafeUploadedItemImage(output)) {
        return output;
      }
    }
    throw new Error('The photo is too large for this local prototype. Try a smaller image.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
