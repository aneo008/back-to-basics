import { render, screen } from '@testing-library/react';
import App from '../src/App';

it('renders the brand', () => {
  render(<App />);
  expect(screen.getByText(/back 2 basics/i)).toBeInTheDocument();
});
