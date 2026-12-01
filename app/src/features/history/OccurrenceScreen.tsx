import { View } from 'react-native';

import { occurrenceFor } from '@/domain/history';
import { RoutineSteps } from '@/features/routines/components/RoutineSteps';
import { statusTone } from '@/features/routines/statusTone';
import type { RouteOf } from '@/navigation/routes';
import { usePlan } from '@/state/PlanContext';
import { Eyebrow, Heading, Meta, Notice, Pill, Row } from '@/ui';

// One journal record: the routine's steps exactly as they were when it was completed or skipped.
export function OccurrenceScreen({ route }: { route: RouteOf<'occurrence'> }) {
  const { plan } = usePlan();
  const item = occurrenceFor(plan, route.id, route.date);
  if (!item) return <Notice>This occurrence is no longer available.</Notice>;
  const [tone, icon] = statusTone[item.status];
  return (
    <>
      <View style={{ gap: 10 }}>
        <Eyebrow label="Journal record" />
        <Heading size="xl">{item.name}</Heading>
        <Row>
          <Meta icon="calendar">
            {item.date} · {item.time}
          </Meta>
          <Pill tone={tone} icon={icon} label={item.status} />
        </Row>
      </View>
      <RoutineSteps steps={item.steps} />
    </>
  );
}
