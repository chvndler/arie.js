export type PointerKind = 'mouse' | 'pen' | 'touch' | '';

export interface PointerState {
  /** Client (viewport) coordinates in px. Viewport center until the first move. */
  x: number;
  y: number;
  pageX: number;
  pageY: number;
  screenX: number;
  screenY: number;
  /** Normalized 0–1 position inside the viewport. */
  u: number;
  v: number;
  /** Centered −1…1 position (0 = viewport center). Ideal parallax input. */
  nx: number;
  ny: number;
  /** Degrees `[0, 360)` from the viewport center, 0 = right, clockwise. */
  angle: number;
  /** Px from the viewport center. */
  distance: number;
  /** Smoothed velocity in px/s. */
  vx: number;
  vy: number;
  speed: number;
  /** 0–1. Pointer Events pressure where available, 0.5 for a pressed mouse. */
  pressure: number;
  pointerType: PointerKind;
  down: boolean;
  /** `true` once the pointer has moved inside the window and not left it. */
  inside: boolean;
}

export interface ScrollState {
  x: number;
  y: number;
  maxX: number;
  maxY: number;
  /** 0–1 vertical progress through the whole document. */
  progress: number;
  progressX: number;
  /** Smoothed vertical scroll velocity in px/s. */
  velocity: number;
  /** Direction of the last scroll movement: −1 up, 1 down, 0 none yet. */
  direction: -1 | 0 | 1;
  /** Direction of the last wheel event: −1 up, 1 down, 0 none yet. */
  wheel: -1 | 0 | 1;
}

export interface ViewportState {
  width: number;
  height: number;
}

export interface ArieFrame {
  /** Frame timestamp in ms (rAF clock). */
  time: number;
  /** Seconds since the previous frame, clamped to 0.1. */
  dt: number;
  /** Monotonic frame counter. */
  frame: number;
  pointer: PointerState;
  scroll: ScrollState;
  viewport: ViewportState;
  /** Type of the last raw DOM event that fed the bus. */
  event: string;
  /** Mirrors `prefers-reduced-motion: reduce`. */
  reducedMotion: boolean;
}

export interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TargetState {
  /** Pointer position relative to the element's top-left corner, px. */
  x: number;
  y: number;
  /** Pointer position normalized to the element box, 0–1 (clamped). */
  u: number;
  v: number;
  /** Pointer position centered on the element, −1…1 inside the box (unclamped outside). */
  nx: number;
  ny: number;
  /** Degrees `[0, 360)` from the element center to the pointer, 0 = right, clockwise. */
  angle: number;
  /** Px from the element center to the pointer. */
  distance: number;
  hover: boolean;
  /** Pointer pressure while hovering, otherwise 0. */
  pressure: number;
  /** `true` while a press that started on this element is held. */
  down: boolean;
  rect: TargetRect;
  /** 0 when the element enters at the viewport bottom, 1 when it leaves at the top. */
  progress: number;
  /** For tall sections: 0 when top hits viewport top, 1 when bottom hits viewport bottom. */
  sticky: number;
  /** Any part of the element intersects the viewport. */
  visible: boolean;
}

/** Return `true` to keep the loop running next frame (e.g. while a spring settles). */
export type FrameCallback = (frame: ArieFrame) => boolean | void;
