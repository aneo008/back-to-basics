import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

beforeEach(() => localStorage.clear());

async function openSheet() {
  const user = userEvent.setup();
  render(<App />);
  const opener = screen.getByRole('button', { name: 'Edit lists' });
  await user.click(opener);
  return { user, opener };
}

it('focuses Close and makes the trainer inert while the sheet is open (review 4)', async () => {
  const { opener } = await openSheet();
  expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  expect(opener.closest('.trainer')).toHaveAttribute('inert');
});

it('closes the sheet with Escape and returns focus (review 4)', async () => {
  const { user, opener } = await openSheet();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument());
  expect(opener.closest('.trainer')).not.toHaveAttribute('inert');
  expect(opener).toHaveFocus();
});

it('closes the sheet on the Back gesture instead of leaving the app (review 4)', async () => {
  await openSheet();
  expect(history.state).toMatchObject({ b2bSheet: true });
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  });
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument());
});

it('Escape in the reset dialog closes only the dialog (review 4)', async () => {
  const { user } = await openSheet();
  await user.click(screen.getByRole('button', { name: 'Reset to defaults' }));
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
});
