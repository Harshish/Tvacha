import { usePlan } from '@/state/PlanContext';
import { usePalette } from '@/theme';
import { Card, ChapterTitle, EmptyState } from '@/ui';

// The title above the history list (see `useHistoryList`), or an empty state.
export function HistoryScreen() {
  const t = usePalette();
  const { plan } = usePlan();
  return (
    <>
      <ChapterTitle
        title="History"
        hindi="इतिहास"
        eyebrow="Journal"
        color={t.sand}
        sprig="turmeric"
        detail="Each day you completed or skipped a routine."
      />
      {plan.history.length === 0 && (
        <Card>
          <EmptyState
            title="No history yet"
            sprig="turmeric"
            color={t.sand}
            body="Completed and skipped occurrences will appear here."
          />
        </Card>
      )}
    </>
  );
}
