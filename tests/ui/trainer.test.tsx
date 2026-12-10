import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppStateProvider } from '../../src/state/AppState';
import { TrainerScreen } from '../../src/ui/TrainerScreen';
import type { Rng } from '../../src/domain/random';
import { KEY } from '../../src/domain/storage';
import { memoryStorage } from '../helpers/memoryStorage';

/** An rng that always returns the same value, so picks are predictable. */
const fixed = (v: number): Rng => () => v;

function setup(opts: { rng?: Rng; storage?: Storage; onOpenSettings?: () => void } = {}) {
  const onOpenSettings = opts.onOpenSettings ?? vi.fn();
  render(
    <AppStateProvider storage={opts.storage ?? memoryStorage()}>
      <TrainerScreen onOpenSettings={onOpenSettings} rng={opts.rng ?? fixed(0)} />
    </AppStateProvider>,
  );
  return { user: userEvent.setup(), onOpenSettings };
}

const results = () => screen.getByTestId('results');

it('shows the empty state before the first roll', () => {
  setup();
  expect(screen.getByText('Tap roll to get your first prompt')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'ROLL' })).toBeInTheDocument();
});

it('rolls a freestyle prompt', async () => {
  const { user } = setup({ rng: fixed(0) });
  await user.click(screen.getByRole('button', { name: 'ROLL' }));
  const r = within(results());
  for (const label of [/energy/i, /body/i, /height/i, /texture/i]) expect(r.getByText(label)).toBeInTheDocument();
  // rng 0 always takes the first enabled item: Zero (flow), Head + Left shoulder, High, Sharp
  expect(r.getByText('Zero (flow)')).toBeInTheDocument();
  expect(r.getByText('Head')).toBeInTheDocument();
  expect(r.getByText('Left shoulder')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'ROLL AGAIN' })).toBeInTheDocument();
});

it('keeps the count within 1..5', async () => {
  const { user } = setup();
  const more = screen.getByRole('button', { name: 'More' });
  for (let i = 0; i < 6; i++) await user.click(more);
  expect(screen.getByTestId('count')).toHaveTextContent('5');
  const fewer = screen.getByRole('button', { name: 'Fewer' });
  for (let i = 0; i < 8; i++) await user.click(fewer);
  expect(screen.getByTestId('count')).toHaveTextContent('1');
});

it('rolls party moves from the chosen category only', async () => {
  const { user } = setup({ rng: fixed(0) });
  await user.click(screen.getByRole('button', { name: 'Party' }));
  for (const chip of ['ALL', 'DOWN', 'UP', 'OTHERS']) expect(screen.getByRole('button', { name: chip })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'UP' }));
  await user.click(screen.getByRole('button', { name: 'ROLL' }));
  const r = within(results());
  expect(r.getByText('Up Bounce')).toBeInTheDocument();
  expect(r.queryByText('Down Bounce')).not.toBeInTheDocument();
  expect(r.getByText('Bart simpson')).toBeInTheDocument();
});

it('shows only the newest result after a quick double tap (Review Focus 3)', async () => {
  let calls = 0;
  // First roll: every pick takes the first item. Second roll: every pick takes the last item.
  const rng: Rng = () => (calls++ < 5 ? 0 : 0.999);
  const { user } = setup({ rng });
  await user.click(screen.getByRole('button', { name: 'ROLL' }));
  await user.click(screen.getByRole('button', { name: 'ROLL AGAIN' }));
  const r = within(results());
  expect(r.queryByText('Zero (flow)')).not.toBeInTheDocument();
  expect(r.queryByText('Sharp')).not.toBeInTheDocument();
  expect(r.getByText('100%')).toBeInTheDocument();
});

it('notes a shortfall instead of showing blanks', async () => {
  const saved = {
    version: 1,
    builtIns: ['head', 'left-shoulder', 'right-shoulder', 'chest', 'lh', 'rh', 'hips']
      .map((s) => ({ id: `body:${s}`, enabled: false })),
    custom: [], lastTrainer: 'freestyle', count: { freestyle: 5, party: 3 }, partyFilter: 'all',
  };
  const { user } = setup({ storage: memoryStorage(JSON.stringify(saved)) });
  await user.click(screen.getByRole('button', { name: 'ROLL' }));
  expect(screen.getByText('Only 2 on in Body')).toBeInTheDocument();
});

it('offers settings when damaged data leaves a category empty', async () => {
  const saved = {
    version: 1,
    builtIns: ['zero-flow', '50', '100'].map((s) => ({ id: `energy:${s}`, enabled: false })),
    custom: [], lastTrainer: 'freestyle', count: { freestyle: 2, party: 3 }, partyFilter: 'all',
  };
  const storage = memoryStorage(JSON.stringify(saved));
  expect(storage.getItem(KEY)).toContain('energy:100');
  const { user, onOpenSettings } = setup({ storage });
  await user.click(screen.getByRole('button', { name: 'Turn some moves on' }));
  expect(onOpenSettings).toHaveBeenCalled();
});

it('remembers the trainer you used last', async () => {
  const storage = memoryStorage();
  const { user } = setup({ storage });
  await user.click(screen.getByRole('button', { name: 'Party' }));
  expect(JSON.parse(storage.getItem(KEY)!).lastTrainer).toBe('party');
});
