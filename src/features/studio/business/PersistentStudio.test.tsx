import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';

import PersistentStudio from './PersistentStudio';

function Draft() {
  const [value, setValue] = useState('');

  return (
    <input aria-label="Design draft" value={value} onChange={(e) => setValue(e.target.value)} />
  );
}

test('mounts lazily and preserves input on tab changes', () => {
  const view = render(
    <PersistentStudio active={false}>
      <Draft />
    </PersistentStudio>
  );

  expect(screen.queryByLabelText('Design draft')).toBeNull();
  view.rerender(
    <PersistentStudio active>
      <Draft />
    </PersistentStudio>
  );
  fireEvent.change(screen.getByLabelText('Design draft'), { target: { value: 'My idea' } });
  view.rerender(
    <PersistentStudio active={false}>
      <Draft />
    </PersistentStudio>
  );
  expect(screen.getByLabelText('Design draft')).not.toBeVisible();
  view.rerender(
    <PersistentStudio active>
      <Draft />
    </PersistentStudio>
  );
  expect(screen.getByLabelText('Design draft')).toHaveValue('My idea');
});

test('explicit session key change resets draft', () => {
  const view = render(
    <PersistentStudio active key="old">
      <Draft />
    </PersistentStudio>
  );

  fireEvent.change(screen.getByLabelText('Design draft'), { target: { value: 'My idea' } });
  view.rerender(
    <PersistentStudio active key="new">
      <Draft />
    </PersistentStudio>
  );
  expect(screen.getByLabelText('Design draft')).toHaveValue('');
});
