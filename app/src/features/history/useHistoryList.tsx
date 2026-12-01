import { useMemo } from 'react';

import { occurrenceKey, sortedHistory } from '@/domain/history';
import type { Occurrence } from '@/domain/types';
import { useRoutes } from '@/navigation/useRoutes';
import { usePlan } from '@/state/PlanContext';
import type { PageList } from '@/ui';

import { HistoryRow } from './components/HistoryRow';

// History is long, so the page renders it as a virtualised list under the screen's title. Sorted only while shown.
export function useHistoryList(shown: boolean): PageList<Occurrence> | undefined {
  const { plan } = usePlan();
  const routes = useRoutes();
  const records = plan.history;
  const history = useMemo(() => (shown ? sortedHistory(records) : []), [shown, records]);
  if (!shown) return undefined;
  return {
    data: history,
    keyExtractor: occurrenceKey,
    renderItem: ({ item, index }) => (
      <HistoryRow
        item={item}
        first={index === 0}
        last={index === history.length - 1}
        onPress={() => routes.openOccurrence(item.routineId, item.date)}
      />
    ),
  };
}
