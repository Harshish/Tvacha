import { useState } from 'react';

import { Button, Card, Copy, Heading, Row } from '@/ui';

// Delete with a confirmation step in place.
export function DeleteRoutine({
  name,
  saving,
  confirm,
}: {
  name: string;
  saving: boolean;
  confirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Row>
        <Button
          label="Delete routine"
          icon="trash"
          variant="ghost"
          disabled={saving}
          onPress={() => setAsking(true)}
        />
      </Row>
    );
  }
  return (
    <Card>
      <Heading size="sm">Delete “{name}”?</Heading>
      <Copy>
        Its reminder stops. Past records stay in History. Steps it shares with other routines are
        kept.
      </Copy>
      <Row>
        <Button
          label="Delete"
          accessibilityLabel="Confirm delete routine"
          icon="trash"
          variant="solid"
          disabled={saving}
          onPress={confirm}
        />
        <Button label="Cancel" variant="ghost" onPress={() => setAsking(false)} />
      </Row>
    </Card>
  );
}
