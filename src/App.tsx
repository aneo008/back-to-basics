import { AppStateProvider } from './state/AppState';
import { TrainerScreen } from './ui/TrainerScreen';

export default function App() {
  return (
    <AppStateProvider>
      <TrainerScreen onOpenSettings={() => {}} />
    </AppStateProvider>
  );
}
