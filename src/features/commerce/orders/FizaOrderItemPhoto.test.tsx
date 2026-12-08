import { fireEvent, render, screen } from '@testing-library/react';
import FizaOrderItemPhoto, { orderItemPhotoSources } from './FizaOrderItemPhoto';

describe('Fiza order product image recovery', () => {
  const item = {
    id: 88,
    ready_made_outfit_meta: { image_url: 'https://example.test/cover.png' },
    outfit_type_image_link: 'https://example.test/legacy.png',
    cloth_image_file_details: ['https://example.test/saved.png'],
  };

  it('prioritizes product cover and deduplicates safe order images', () => {
    expect(
      orderItemPhotoSources({
        ...item,
        cloth_image_file_details: ['https://example.test/cover.png', 'javascript:bad()'],
      })
    ).toEqual(['https://example.test/cover.png', 'https://example.test/legacy.png']);
  });

  it('tries each saved image if the previous URL fails', () => {
    render(<FizaOrderItemPhoto item={item} />);
    expect(screen.getByAltText('Purchased item')).toHaveAttribute(
      'src',
      'https://example.test/cover.png'
    );
    fireEvent.error(screen.getByAltText('Purchased item'));
    expect(screen.getByAltText('Purchased item')).toHaveAttribute(
      'src',
      'https://example.test/legacy.png'
    );
    fireEvent.error(screen.getByAltText('Purchased item'));
    expect(screen.getByAltText('Purchased item')).toHaveAttribute(
      'src',
      'https://example.test/saved.png'
    );
  });

  it('shows a placeholder and asks for fresh signed URLs after all sources fail', () => {
    const refresh = jest.fn();
    render(<FizaOrderItemPhoto item={item} onAllFailed={refresh} />);
    for (let i = 0; i < 3; i++) {
      fireEvent.error(screen.getByAltText('Purchased item'));
    }
    expect(screen.getByRole('img', { name: 'Item image unavailable' })).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('uses a placeholder for an image-free order without retrying', () => {
    const refresh = jest.fn();
    render(<FizaOrderItemPhoto item={{ id: 89 }} onAllFailed={refresh} />);
    expect(screen.getByRole('img', { name: 'Item image unavailable' })).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });
});
