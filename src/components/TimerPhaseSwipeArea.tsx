import { type PropsWithChildren, useMemo } from 'react';
import { PanResponder, Platform, StyleSheet, View } from 'react-native';

import {
  canCapturePhaseSwipe,
  getPhaseSwipeDirection,
  isTouchInsideTimerRing,
  type PhaseSwipeDirection,
} from '@/features/timer/timer.phaseSelection';

type TimerPhaseSwipeAreaProps = PropsWithChildren<{
  diameter: number;
  phaseLabel: string;
  accessibilityLabel: string;
  disabled: boolean;
  onSwipe: (direction: PhaseSwipeDirection) => void;
}>;

// Gesture bookkeeping belongs to the responder, rather than React render state.
function createPhaseSwipeResponder(
  diameter: number, disabled: boolean, onSwipe: (direction: PhaseSwipeDirection) => void,
): ReturnType<typeof PanResponder.create> {
  let eligible = false;
  let startX = 0;
  let startY = 0;
  return PanResponder.create({
    onStartShouldSetPanResponderCapture: (event, gesture) => {
      eligible = !disabled && gesture.numberActiveTouches === 1
        && isTouchInsideTimerRing(event.nativeEvent.locationX, event.nativeEvent.locationY, diameter);
      startX = event.nativeEvent.pageX;
      startY = event.nativeEvent.pageY;
      return false;
    },
    onMoveShouldSetPanResponderCapture: (_event, gesture) => eligible
      && canCapturePhaseSwipe(gesture.dx, gesture.dy, gesture.numberActiveTouches),
    onPanResponderStart: (_event, gesture) => {
      if (gesture.numberActiveTouches > 1) eligible = false;
    },
    onPanResponderMove: (_event, gesture) => {
      if (gesture.numberActiveTouches > 1) eligible = false;
    },
    onPanResponderRelease: (event) => {
      // PanResponder resets dx/dy when it claims a drag; include movement before that claim.
      const direction = getPhaseSwipeDirection(event.nativeEvent.pageX - startX, event.nativeEvent.pageY - startY);
      if (eligible && direction) onSwipe(direction);
      eligible = false;
    },
    // Once a horizontal swipe is claimed, finish it without the parent taking over.
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => { eligible = false; },
  });
}

/** Owns gesture input only; the timer reducer owns phase selection. */
export function TimerPhaseSwipeArea({
  children, diameter, phaseLabel, accessibilityLabel, disabled, onSwipe,
}: TimerPhaseSwipeAreaProps) {
  // Keep the responder stable across countdown ticks, including during a drag.
  const responder = useMemo(() => createPhaseSwipeResponder(diameter, disabled, onSwipe),
    [diameter, disabled, onSwipe]);

  // React Native Web forwards keyboard events; native platforms use the adjustable actions below.
  const keyboardProps = Platform.OS === 'web' ? {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (disabled || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      onSwipe(event.key === 'ArrowRight' ? 'next' : 'previous');
    },
  } : {};

  return (
    <View
      {...responder.panHandlers}
      {...keyboardProps}
      accessible
      focusable={!disabled}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: phaseLabel }}
      aria-valuetext={phaseLabel}
      accessibilityHint="Swipe left or right to select a session. Changing sessions stops the timer."
      accessibilityState={{ disabled, busy: disabled }}
      accessibilityActions={[
        { name: 'increment', label: 'Next session type' },
        { name: 'decrement', label: 'Previous session type' },
      ]}
      onAccessibilityAction={(event) => {
        if (disabled) return;
        if (event.nativeEvent.actionName === 'increment') onSwipe('next');
        if (event.nativeEvent.actionName === 'decrement') onSwipe('previous');
      }}
      style={[styles.area, { width: diameter, height: diameter }]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignItems: 'center', justifyContent: 'center', pointerEvents: 'box-only', userSelect: 'none' },
});

