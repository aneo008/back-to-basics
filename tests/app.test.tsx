import { render, screen } from '@testing-library/react';
import App from '../src/App';

it('renders the brand', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /back 2 basics/i })).toBeInTheDocument();
});
