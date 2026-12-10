import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../../src/state/AppState';
import { EditSheet } from '../../src/ui/EditSheet';
import { memoryStorage } from '../helpers/memoryStorage';

function setup(trainer: 'freestyle' | 'party' = 'freestyle') {
  render(
    <AppStateProvider storage={memoryStorage()}>
      <EditSheet open trainer={trainer} onClose={() => {}} />
    </AppStateProvider>,
  );
  return userEvent.setup({ advanceTimers: (ms) => { if (vi.isFakeTimers()) vi.advanceTimersByTime(ms); } });
}

const body = () => within(screen.getByRole('region', { name: 'Body' }));

afterEach(() => vi.useRealTimers());

it('counts and toggles items', async () => {
  const user = setup();
  expect(body().getByText('Body (9 of 9 on)')).toBeInTheDocument();
  await user.click(body().getByRole('switch', { name: 'Head' }));
  expect(body().getByText('Body (8 of 9 on)')).toBeInTheDocument();
  expect(body().getByRole('switch', { name: 'Head' })).toHaveAttribute('aria-checked', 'false');
});

it('switches a category off except one', async () => {
  const user = setup();
  await user.click(body().getByRole('button', { name: 'All off' }));
  expect(body().getByText('Body (1 of 9 on)')).toBeInTheDocument();
  await user.click(body().getByRole('button', { name: 'All on' }));
  expect(body().getByText('Body (9 of 9 on)')).toBeInTheDocument();
});

it('will not switch off the last item and says why', async () => {
  const user = setup();
  await user.click(body().getByRole('button', { name: 'All off' }));
  await user.click(body().getByRole('switch', { name: 'Head' }));
  expect(body().getByRole('switch', { name: 'Head' })).toHaveAttribute('aria-checked', 'true');
  expect(body().getByText('Keep at least one on')).toBeInTheDocument();
});

it('adds custom items and refuses duplicates', async () => {
  const user = setup();
  await user.type(body().getByRole('textbox', { name: 'Add to Body' }), 'spin arm{Enter}');
  expect(body().getByRole('switch', { name: 'spin arm' })).toBeInTheDocument();
  expect(body().getByRole('button', { name: 'Delete spin arm' })).toBeInTheDocument();
  await user.type(body().getByRole('textbox', { name: 'Add to Body' }), 'Spin Arm{Enter}');
  expect(body().getByText('Already in this list')).toBeInTheDocument();
  await user.clear(body().getByRole('textbox', { name: 'Add to Body' }));
  await user.type(body().getByRole('textbox', { name: 'Add to Body' }), '   {Enter}');
  expect(body().getByText("Can't be empty")).toBeInTheDocument();
});

it('caps new labels at 40 characters', () => {
  setup();
  expect(body().getByRole('textbox', { name: 'Add to Body' })).toHaveAttribute('maxLength', '40');
});

it('has no delete button on built-ins', () => {
  setup();
  expect(body().queryByRole('button', { name: 'Delete Head' })).not.toBeInTheDocument();
});

it('deletes with a 5-second undo', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = setup();
  await user.type(body().getByRole('textbox', { name: 'Add to Body' }), 'Spin arm{Enter}');
  await user.click(body().getByRole('button', { name: 'Delete Spin arm' }));
  expect(body().queryByRole('switch', { name: 'Spin arm' })).not.toBeInTheDocument();
  expect(screen.getByText('Deleted ‘Spin arm’')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Undo' }));
  expect(body().getByRole('switch', { name: 'Spin arm' })).toBeInTheDocument();

  await user.click(body().getByRole('button', { name: 'Delete Spin arm' }));
  act(() => vi.advanceTimersByTime(4900));
  expect(screen.getByText('Deleted ‘Spin arm’')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(200));
  await waitFor(() => expect(screen.queryByText('Deleted ‘Spin arm’')).not.toBeInTheDocument());
});

it('focuses a category on one item', async () => {
  const user = setup();
  await user.click(body().getByRole('button', { name: 'More for Hips' }));
  await user.click(screen.getByRole('menuitem', { name: 'Only this on' }));
  expect(body().getByText('Body (1 of 9 on)')).toBeInTheDocument();
  expect(body().getByRole('switch', { name: 'Hips' })).toHaveAttribute('aria-checked', 'true');
});

it('resets switches or everything', async () => {
  const user = setup();
  await user.type(body().getByRole('textbox', { name: 'Add to Body' }), 'Spin arm{Enter}');
  await user.click(body().getByRole('button', { name: 'All off' }));

  await user.click(screen.getByRole('button', { name: 'Reset to defaults' }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset switches' }));
  expect(body().getByText('Body (10 of 10 on)')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Reset to defaults' }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset everything' }));
  expect(body().queryByRole('switch', { name: 'Spin arm' })).not.toBeInTheDocument();
  expect(body().getByText('Body (9 of 9 on)')).toBeInTheDocument();
});

it('shows party categories on the party tab', async () => {
  const user = setup('party');
  expect(screen.getByRole('region', { name: 'Down Bounce' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Freestyle' }));
  expect(screen.getByRole('region', { name: 'Energy' })).toBeInTheDocument();
});
