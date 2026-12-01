import * as Haptics from 'expo-haptics';

// Fire-and-forget haptics. A device without a haptic engine must never interrupt the action that triggered one.
const quietly = (feedback: Promise<void>) => {
  void feedback.catch(() => {});
};

export const haptics = {
  selection: () => quietly(Haptics.selectionAsync()),
  light: () => quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  success: () => quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
