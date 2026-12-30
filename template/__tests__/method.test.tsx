import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import Method from '../app/method/page';

it('shows the title of the method page', () => {
  render(<Method />);
  expect(screen.getByRole('heading', { name: 'Method' })).toBeTruthy();
});
