import { router } from 'expo-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

export default function NotFoundScreen() {
  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <EmptyState
        icon="compass-outline"
        title="Deze pagina bestaat niet"
        message="Ga terug naar Vandaag om verder te gaan."
        actionLabel="Naar Vandaag"
        onAction={() => router.replace('/')}
      />
    </Screen>
  );
}
