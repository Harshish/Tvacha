import { useEffect, useRef, useState } from 'react';
import { PanResponder, type PanResponderCallbacks } from 'react-native';

type Handlers = Pick<
  PanResponderCallbacks,
  | 'onPanResponderGrant'
  | 'onPanResponderMove'
  | 'onPanResponderRelease'
  | 'onPanResponderTerminate'
  | 'onPanResponderTerminationRequest'
>;

// A drag that claims the touch as soon as it starts (which also stops the page scrolling under it) and whose
// callbacks always see the latest render's handlers.
export function usePan(handlers: Handlers) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  // The callbacks read `latest` during a gesture, never while rendering.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: (e, g) =>
        latest.current.onPanResponderTerminationRequest?.(e, g) ?? false,
      onPanResponderGrant: (e, g) => latest.current.onPanResponderGrant?.(e, g),
      onPanResponderMove: (e, g) => latest.current.onPanResponderMove?.(e, g),
      onPanResponderRelease: (e, g) => latest.current.onPanResponderRelease?.(e, g),
      onPanResponderTerminate: (e, g) => latest.current.onPanResponderTerminate?.(e, g),
    }),
  );
  return pan.panHandlers;
}
