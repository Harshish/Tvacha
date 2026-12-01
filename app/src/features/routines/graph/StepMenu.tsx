import { View } from 'react-native';

import { Button, Row } from '@/ui';

// What a held step can do. `canEdit` is false for a dangling step, which can still be moved or removed.
export function StepMenu({
  canEdit,
  first,
  last,
  saving,
  edit,
  move,
  remove,
}: {
  canEdit: boolean;
  first: boolean;
  last: boolean;
  saving: boolean;
  edit: () => void;
  move: (offset: -1 | 1) => void;
  remove: () => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      <Button label="Edit step" icon="edit" block disabled={saving || !canEdit} onPress={edit} />
      <Row>
        <Button label="Move up" icon="up" disabled={saving || first} onPress={() => move(-1)} />
        <Button label="Move down" icon="down" disabled={saving || last} onPress={() => move(1)} />
      </Row>
      <Button
        label="Remove from routine"
        icon="trash"
        variant="ghost"
        block
        disabled={saving}
        onPress={remove}
      />
    </View>
  );
}
