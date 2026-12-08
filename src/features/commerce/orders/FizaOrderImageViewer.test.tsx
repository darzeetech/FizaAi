import { fireEvent, render, screen } from '@testing-library/react';
import FizaOrderImageViewer from './FizaOrderImageViewer';

describe('Fiza customer order image gallery', () => {
  const images = ['https://s3.example.test/main.png', 'https://s3.example.test/back.png'];

  it('opens authorized order photos without S3 navigation and supports keyboard arrows', () => {
    const close = jest.fn();
    render(
      <FizaOrderImageViewer
        images={images}
        initialIndex={0}
        title="Wedding Dress"
        onClose={close}
      />
    );
    const dialog = screen.getByRole('dialog', { name: 'Wedding Dress image gallery' });
    expect(dialog.querySelector('a[href*="s3.example.test"]')).toBeNull();
    expect(screen.getByAltText('Wedding Dress attachment 1')).toHaveAttribute('src', images[0]);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByAltText('Wedding Dress attachment 2')).toHaveAttribute('src', images[1]);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('supports thumbnails, zoom and close actions', () => {
    const close = jest.fn();
    render(<FizaOrderImageViewer images={images} initialIndex={1} title="Suit" onClose={close} />);
    fireEvent.click(screen.getByRole('button', { name: 'Select order image 1' }));
    expect(screen.getByAltText('Suit attachment 1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('150%')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close order image gallery' }));
    expect(close).toHaveBeenCalledTimes(1);
  });
});
