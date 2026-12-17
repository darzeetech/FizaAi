import { matchingStudioVariants, studioVariantPhoto } from './StudioVariantPicker';

test('matches exact merchant attributes without guessing missing combinations', () => {
  const variants = [
    { id: 1, variant_attributes: { Size: 'L', Color: 'Red' } },
    { id: 2, variant_attributes: { Size: 'L', Color: 'Black' } },
  ];

  expect(matchingStudioVariants(variants, { Size: 'L' })).toHaveLength(2);
  expect(matchingStudioVariants(variants, { Size: 'L', Color: 'Red' })[0].id).toBe(1);
  expect(matchingStudioVariants(variants, { Size: 'XL' })).toHaveLength(0);
});

test('prefers the selected variant photo over its parent', () => {
  expect(studioVariantPhoto({ image_url: 'variant.jpg' }, 'parent.jpg')).toBe('variant.jpg');
  expect(studioVariantPhoto({ imageUrl: ' ' }, 'parent.jpg')).toBe('parent.jpg');
  expect(studioVariantPhoto(null, 'parent.jpg')).toBe('parent.jpg');
});
