import type { TimerPhase } from './timer.types.ts';

export type PhaseSwipeDirection = 'previous' | 'next';

const phases: readonly TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];
const swipeActivationDistance = 12;
const swipeCommitDistance = 40;
const horizontalBias = 1.5;

export function getAdjacentPhase(phase: TimerPhase, direction: PhaseSwipeDirection): TimerPhase {
  const offset = direction === 'next' ? 1 : -1;
  return phases[(phases.indexOf(phase) + offset + phases.length) % phases.length];
}

export function isTouchInsideTimerRing(x: number, y: number, diameter: number): boolean {
  const radius = diameter / 2;
  return Math.hypot(x - radius, y - radius) <= radius;
}

/** Claim only deliberate horizontal movement, leaving vertical scrolling alone. */
export function canCapturePhaseSwipe(dx: number, dy: number, touches: number): boolean {
  return touches === 1 && Number.isFinite(dx) && Number.isFinite(dy)
    && Math.abs(dx) >= swipeActivationDistance && Math.abs(dx) > Math.abs(dy) * horizontalBias;
}

export function getPhaseSwipeDirection(dx: number, dy: number): PhaseSwipeDirection | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)
    || Math.abs(dx) < swipeCommitDistance || Math.abs(dx) <= Math.abs(dy) * horizontalBias) return null;
  return dx < 0 ? 'next' : 'previous';
}
