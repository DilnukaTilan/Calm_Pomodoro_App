import * as Haptics from 'expo-haptics';

/** Optional foreground feedback; unsupported hardware must not affect the timer. */
export async function playCompletionHaptic(): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Haptics may be unavailable in a simulator or development runtime.
  }
}
