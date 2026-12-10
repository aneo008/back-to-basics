import { act, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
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

describe('review fixes', () => {
  function Harness() {
    const [open, setOpen] = useState(true);
    return (
      <AppStateProvider storage={memoryStorage()}>
        <button onClick={() => setOpen((o) => !o)}>toggle sheet</button>
        <EditSheet open={open} trainer="freestyle" onClose={() => setOpen(false)} />
      </AppStateProvider>
    );
  }

  it('does not bring back an expired undo when the sheet reopens (review 2)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Harness />);
    const user = userEvent.setup({ advanceTimers: (ms) => { if (vi.isFakeTimers()) vi.advanceTimersByTime(ms); } });
    await user.type(body().getByRole('textbox', { name: 'Add to Body' }), 'Spin arm{Enter}');
    await user.click(body().getByRole('button', { name: 'Delete Spin arm' }));
    act(() => vi.advanceTimersByTime(5100));
    await user.click(screen.getByRole('button', { name: 'toggle sheet' }));
    await user.click(screen.getByRole('button', { name: 'toggle sheet' }));
    expect(screen.queryByText('Deleted ‘Spin arm’')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('keeps only one item menu open at a time (review 3)', async () => {
    const user = setup();
    await user.click(body().getByRole('button', { name: 'More for Hips' }));
    await user.click(body().getByRole('button', { name: 'More for Legs' }));
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('moves focus into an opened item menu and closes it with Escape (review 3)', async () => {
    const user = setup();
    await user.click(body().getByRole('button', { name: 'More for Hips' }));
    expect(screen.getByRole('menuitem', { name: 'Only this on' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(body().getByRole('button', { name: 'More for Hips' })).toHaveFocus();
  });

  it('closes an item menu on a tap outside it (review 3)', async () => {
    const user = setup();
    await user.click(body().getByRole('button', { name: 'More for Hips' }));
    await user.click(body().getByText('Head'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('long-press on a label opens the menu without toggling anything (review 3)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = setup();
    const label = body().getByText('Hips');
    await user.pointer({ keys: '[TouchA>]', target: label });
    act(() => vi.advanceTimersByTime(600));
    await user.pointer({ keys: '[/TouchA]', target: label });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(body().getByRole('switch', { name: 'Hips' })).toHaveAttribute('aria-checked', 'true');
    expect(body().getByText('Body (9 of 9 on)')).toBeInTheDocument();
  });

  it('focuses the reset dialog, closes it with Escape and returns focus (review 4)', async () => {
    const user = setup();
    const opener = screen.getByRole('button', { name: 'Reset to defaults' });
    await user.click(opener);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('button', { name: 'Reset switches' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('keeps Tab focus inside the reset dialog (review 4)', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: 'Reset to defaults' }));
    const dialog = screen.getByRole('dialog');
    for (let i = 0; i < 4; i++) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });
});

it('long-press on a switch just toggles and does not also open the menu (review 3)', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = setup();
  const sw = body().getByRole('switch', { name: 'Hips' });
  await user.pointer({ keys: '[TouchA>]', target: sw });
  act(() => vi.advanceTimersByTime(600));
  await user.pointer({ keys: '[/TouchA]', target: sw });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

it('keeps the item menu open through a tiny scroll but closes on a real one', async () => {
  const user = setup();
  const sheetBody = document.querySelector<HTMLElement>('.sheet-body')!;
  await user.click(body().getByRole('button', { name: 'More for Legs' }));
  sheetBody.scrollTop = 10;
  act(() => { sheetBody.dispatchEvent(new Event('scroll')); });
  expect(screen.getByRole('menu')).toBeInTheDocument();
  sheetBody.scrollTop = 120;
  act(() => { sheetBody.dispatchEvent(new Event('scroll')); });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});
