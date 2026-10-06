import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

/** Optional foreground feedback; unsupported hardware must not affect the timer. */
export async function playCompletionHaptic(): Promise<void> {
  try {
    if (Platform.OS === 'android') {
      // A light impact is easy to miss on Android; use a short, distinct pulse.
      Vibration.vibrate(220);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Haptics may be unavailable in a simulator or development runtime.
  }
}
