export const emotions = {
  slow: ['CALM', 'CURIOUS', 'PATIENT'],
  fast: ['RESTLESS', 'ELECTRIC', 'FEARLESS'],
  stop: ['HESITANT', 'STILL', 'UNSURE'],
  turn: ['IMPULSIVE', 'INDECISIVE', 'SPONTANEOUS'],
  circle: ['DREAMING', 'THINKING', 'LOST'],
  shake: ['ANXIOUS', 'CHAOTIC', 'FRANTIC'],
  drag: ['DETERMINED', 'FOCUSED', 'STUBBORN'],
} as const;

export type Gesture = keyof typeof emotions;

const FAST_SPEED = 420;
const STOP_MS = 100;

// Sample by distance so small trackpad noise doesn't count as a reversal.
export class GestureTracker {
  private last?: { x: number; y: number; time: number };
  private heading?: number;
  private speed = 0;
  private arc = 0;
  private arcStart = 0;
  private reversal = -Infinity;
  private heldUntil = 0;
  private gesture: Gesture = 'slow';

  sample(x: number, y: number, now: number, down: boolean): Gesture {
    const last = this.last;
    const dx = last ? x - last.x : 0,
      dy = last ? y - last.y : 0;
    const distance = Math.hypot(dx, dy);
    if (last && distance < 5) {
      if (!down && now - last.time >= STOP_MS && this.speed >= FAST_SPEED) {
        this.gesture = 'stop';
        this.speed = 0;
      }
      return this.gesture;
    }
    this.last = { x, y, time: now };
    const elapsed = last ? now - last.time : Infinity;
    if (elapsed >= STOP_MS || down || this.gesture === 'drag') {
      this.heading = undefined;
      this.arc = 0;
      this.reversal = -Infinity;
      this.heldUntil = 0;
    }
    // A single flick can span the entire stage on the first frame after rest.
    this.speed = (distance * 1000) / Math.max(1, Math.min(elapsed, STOP_MS));
    if (down) {
      this.speed = 0;
      this.gesture = 'drag';
      return this.gesture;
    }
    const heading = Math.atan2(dy, dx);
    const delta = heading - (this.heading ?? heading);
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
    this.heading = last ? heading : undefined;

    if (Math.abs(angle) >= Math.PI * 0.4) {
      // A second quick reversal distinguishes a shake from a single turn.
      const reverse = Math.abs(angle) > Math.PI * 0.72 && this.speed > 300;
      this.gesture = reverse && now - this.reversal < 450 ? 'shake' : 'turn';
      this.reversal = reverse ? now : -Infinity;
      this.arc = 0;
      this.heldUntil = now + 230;
    } else {
      // Accumulate signed curvature. Opposite bends cancel rather than
      // turning a zigzag into a circle.
      if (!this.arc || now - this.arcStart > 1400) {
        this.arc = 0;
        this.arcStart = now;
      }
      this.arc += angle;
      // Once a loop is established, a smaller arc sustains it through the next lap.
      const continuing = this.gesture === 'circle' && now < this.heldUntil;
      if (Math.abs(this.arc) > Math.PI * (continuing ? 0.3 : 1.15)) {
        this.gesture = 'circle';
        this.heldUntil = now + 260;
        this.arc = 0;
      } else if (now >= this.heldUntil) {
        this.gesture = this.speed >= FAST_SPEED ? 'fast' : 'slow';
      }
    }
    return this.gesture;
  }
}
