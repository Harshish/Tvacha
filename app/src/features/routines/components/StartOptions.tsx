import { Platform } from 'react-native';

import { useRoutes } from '@/navigation/useRoutes';
import { useCatalog } from '@/state/CatalogContext';
import { usePlan } from '@/state/PlanContext';
import { Button, Notice, Row } from '@/ui';

const storageNotice =
  Platform.OS === 'web'
    ? 'Saved only in this browser. Clearing site data can permanently erase your plan and recipes.'
    : 'Saved only on this phone. Clearing app data or losing this phone can permanently erase your plan and recipes.';

// Whether `StartOptions` has anything to show.
export function useHasStartOptions() {
  const { plan } = usePlan();
  const { starter } = useCatalog();
  return !!starter || !plan.routines.length;
}

// Ways to begin: a reviewed starter when one is approved, and, before the first routine, where data is kept.
export function StartOptions() {
  const { plan } = usePlan();
  const { starter } = useCatalog();
  const routes = useRoutes();
  return (
    <>
      {starter && (
        <Row>
          <Button
            label="Start from a reviewed routine"
            variant="accent"
            icon="book"
            onPress={routes.openGuidance}
          />
        </Row>
      )}
      {!plan.routines.length && <Notice tone="info">{storageNotice}</Notice>}
    </>
  );
}
