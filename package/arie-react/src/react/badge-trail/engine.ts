// Adapted from https://design.how/vault/badge-trail (MIT, Arlan Marat). See LICENSE.
import type { PointerState } from '../../core/types.js';
import { emotions, GestureTracker, type Gesture } from './gesture';
import {
  nextWordBag,
  badgeStyle,
  badgeColors,
  type BadgeTrailTheme,
  type BadgeTrailVariant,
} from './badges.js';
import {
  APPEAR_MS,
  FADE_MS,
  FONT_PX,
  GAP,
  HOLD_MS,
  INTENSITY_FLOOR,
  PAD_X,
  PAD_Y,
  TELEMETRY_EVERY,
  SPEED_FULL,
} from './params';

const LIFE_MS = APPEAR_MS + HOLD_MS + FADE_MS;

const SLAM_OFFSET = 5;
const SLAM_OVERSHOOT = 1.03;
const IDLE_WOBBLE = 0.35;
const IDLE_BREATH = 0.01;
const SCRAMBLE_MS = 130;
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*';
const REPEL_PX = 3;
const REPEL_RANGE = 64;
const REPEL_CHASE = 0.16;
const REPEL_DECAY = 0.05;
const GHOST_IDLE_MS = 600;
const GHOST_BLEND_MS = 420;
const GHOST = {
  fx: 0.00156,
  fx2: 0.00465,
  ax: 0.3,
  ax2: 0.11,
  fy: 0.00219,
  fy2: 0.0063,
  ay: 0.3,
  ay2: 0.12,
};

type Reading = Pick<PointerState, 'x' | 'y' | 'speed'>;
type Badge = {
  element?: HTMLSpanElement;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  phase: number;
  intensity: number;
  born: number;
  dirX: number;
  dirY: number;
  exitRot: number;
  seed: number;
  depth: number;
  reading: boolean;
  scram: string;
  offX: number;
  offY: number;
  tgtX: number;
  tgtY: number;
};

type Motion = {
  dx: number;
  dy: number;
  scale: number;
  rot: number;
  opacity: number;
};

function badgeMotion(b: Badge, clock: number): Motion {
  const age = clock - b.born;
  let opacity = 1;
  let scale = 1;
  let rot = 0;
  let dx = 0;
  let dy = 0;
  if (age < APPEAR_MS) {
    const t = age / APPEAR_MS;
    const spring = 1 - Math.pow(1 - t, 3);
    opacity = Math.min(1, t * 1.4);
    scale = 0.9 + 0.1 * spring + (SLAM_OVERSHOOT - 1) * Math.sin(Math.PI * t);
    const back = (1 - spring) * SLAM_OFFSET;
    dx = -b.dirX * back;
    dy = -b.dirY * back;
  } else if (age > APPEAR_MS + HOLD_MS) {
    const t = Math.min(1, (age - APPEAR_MS - HOLD_MS) / FADE_MS);
    const e = t * t;
    opacity = 1 - t;
    scale = 1 - 0.2 * e;
    rot = b.exitRot * e;
  }
  if (age >= APPEAR_MS) {
    const idle = opacity;
    const p = clock * 0.004 + b.seed;
    dx += Math.sin(p) * IDLE_WOBBLE * idle;
    dy += Math.cos(p * 1.3 + 0.7) * IDLE_WOBBLE * idle;
    scale += Math.sin(p * 0.9) * IDLE_BREATH * idle;
  }
  return { dx, dy, scale, rot, opacity };
}

function hits(x: number, y: number, w: number, h: number, b: Badge): boolean {
  return (
    x < b.x + b.w + GAP &&
    x + w + GAP > b.x &&
    y < b.y + b.h + GAP &&
    y + h + GAP > b.y
  );
}

export interface TrailSettings {
  dropMs: number;
  minTravel: number;
  maxLive: number;
  ghost: boolean;
  telemetry: boolean;
}

// Use viewport CSS pixels, independent of the badge layer's visual scale.
const readings = [
  (p: Reading) => `${Math.round(p.speed)} PX/S`,
  (p: Reading, prev: Reading) => {
    const angle = Math.round(
      (Math.atan2(p.y - prev.y, p.x - prev.x) * 180) / Math.PI
    );
    return `${angle}°`.replace('-', '−');
  },
  (p: Reading) => `X: ${Math.round(p.x)}`,
  (p: Reading) => `Y: ${Math.round(p.y)}`,
  (p: Reading, prev: Reading) =>
    `Δ ${Math.round(Math.hypot(p.x - prev.x, p.y - prev.y))}PX`,
];

export class BadgeTrailEngine {
  private live: Badge[] = [];
  private seq = 0;
  private pointerDrops = 0;
  private previousPointer?: Reading;
  private clock = 0;
  private pointing = false;
  private pending?: { gesture: Gesture; text: string };
  private tracker?: GestureTracker;
  private stopped = false;
  private px = -1;
  private py = -1;
  private prevPx = -1;
  private prevPy = -1;
  private lastDrop = { t: 0, x: 0, y: 0, have: false };
  private leftAt = -Infinity;
  private blendFrom = { x: 0, y: 0 };
  private readonly nextWord: (gesture: Gesture) => string;
  private readonly startPhase: number;
  private theme: BadgeTrailTheme = 'spectrum';
  private variant: BadgeTrailVariant = 'rounded';

  constructor(
    private layer: HTMLDivElement | null,
    words: readonly string[],
    private charW: number,
    private random = Math.random
  ) {
    this.startPhase = random();
    if (words.length) {
      this.nextWord = nextWordBag(words, random);
    } else {
      this.tracker = new GestureTracker();
      const bags = new Map<Gesture, () => string>();
      this.nextWord = gesture => {
        let next = bags.get(gesture);
        if (!next) {
          next = nextWordBag(emotions[gesture], random);
          bags.set(gesture, next);
        }
        return next();
      };
    }
  }

  setAppearance(theme: BadgeTrailTheme, variant: BadgeTrailVariant) {
    if (this.theme === theme && this.variant === variant) return;
    this.theme = theme;
    this.variant = variant;
    for (const badge of this.live) {
      if (badge.element)
        Object.assign(badge.element.style, this.appearance(badge));
    }
  }

  private appearance(b: Badge) {
    return badgeStyle(
      this.theme,
      this.variant,
      b.phase,
      b.intensity,
      b.reading
    );
  }

  destroy() {
    this.layer?.replaceChildren();
    this.live = [];
  }

  private ghost(t: number, w: number, h: number): [number, number] {
    const g = GHOST;
    return [
      w * 0.5 +
        (Math.sin(t * g.fx) * g.ax + Math.sin(t * g.fx2 + 2.3) * g.ax2) * w,
      h * 0.5 +
        (Math.sin(t * g.fy + 1.7) * g.ay + Math.cos(t * g.fy2 + 0.6) * g.ay2) *
          h,
    ];
  }

  advance(
    dt: number,
    w: number,
    h: number,
    point: {
      x: number;
      y: number;
      down: boolean;
      pointer: Reading;
    } | null,
    settings: TrailSettings
  ) {
    this.clock += dt * 1000;
    const now = this.clock;
    const dtFrames = Math.min(4, dt * 60);
    if (!point && this.pointing) {
      this.blendFrom = { x: this.px, y: this.py };
      this.leftAt = now;
    }
    if (this.tracker && this.pointing !== !!point) {
      this.tracker = new GestureTracker();
      this.pending = undefined;
      this.stopped = false;
    }
    if (!point || !settings.telemetry) this.previousPointer = undefined;
    this.pointing = !!point;
    if (point) {
      this.px = point.x;
      this.py = point.y;
    } else if (settings.ghost && now - this.leftAt >= GHOST_IDLE_MS) {
      const [gx, gy] = this.ghost(now, w, h);
      const k = Math.min(
        1,
        (now - this.leftAt - GHOST_IDLE_MS) / GHOST_BLEND_MS
      );
      const blending = isFinite(this.leftAt) && k < 1;
      this.px = blending ? this.blendFrom.x + (gx - this.blendFrom.x) * k : gx;
      this.py = blending ? this.blendFrom.y + (gy - this.blendFrom.y) * k : gy;
    } else {
      this.px = this.py = -1;
    }

    const live = this.live;
    while (
      live.length &&
      (now - live[0].born >= LIFE_MS || live.length > settings.maxLive)
    ) {
      const oldest = live.shift()!;
      oldest.element?.remove();
    }
    if (this.px >= 0) {
      // Track every frame, even between drops or when the layer is full.
      const gesture =
        this.tracker?.sample(this.px, this.py, now, point?.down ?? false) ??
        'slow';
      if (gesture !== 'stop') this.stopped = false;
      if (!this.stopped && live.length < settings.maxLive)
        this.drop(
          now,
          w,
          h,
          settings,
          dtFrames,
          gesture,
          settings.telemetry ? point?.pointer : undefined
        );
    }
    this.prevPx = this.px;
    this.prevPy = this.py;

    const n = live.length;
    const chaseK = 1 - Math.pow(1 - REPEL_CHASE, dtFrames);
    const decayK = 1 - Math.pow(1 - REPEL_DECAY, dtFrames);
    for (let i = 0; i < n; i++) {
      const b = live[i];
      b.depth = n > 1 ? 1 - i / (n - 1) : 0;
      b.offX += (b.tgtX - b.offX) * chaseK;
      b.offY += (b.tgtY - b.offY) * chaseK;
      b.tgtX *= 1 - decayK;
      b.tgtY *= 1 - decayK;
      const age = now - b.born;
      if (!b.reading && age < SCRAMBLE_MS && b.text.length > 1) {
        const locked = Math.floor((age / SCRAMBLE_MS) * b.text.length);
        let s = '';
        for (let c = 0; c < b.text.length; c++)
          s +=
            c < locked
              ? b.text[c]
              : SCRAMBLE_CHARS[
                  Math.floor(this.random() * SCRAMBLE_CHARS.length)
                ];
        b.scram = s;
      } else b.scram = b.text;
    }
    for (const badge of live) this.paint(badge, now);
    // Keep time advancing for intervals longer than a badge lifetime.
    const cooling =
      this.lastDrop.have && now - this.lastDrop.t < settings.dropMs;
    return live.length > 0 || cooling || (!point && settings.ghost);
  }

  snapshot() {
    return this.live.map(b => {
      const m = pose(b, this.clock);
      return {
        born: b.born,
        text: b.text,
        display: b.scram,
        outlined: b.reading,
        width: b.w,
        height: b.h,
        x: b.x + b.w / 2 + m.dx,
        y: b.y + b.h / 2 + m.dy,
        scale: m.scale,
        rotation: m.rot,
        opacity: m.opacity,
        ...badgeColors(this.theme, b.phase, b.intensity),
      };
    });
  }

  private paint(b: Badge, now: number) {
    if (!this.layer) return;
    let span = b.element;
    if (!span) {
      span = document.createElement('span');
      Object.assign(span.style, {
        position: 'absolute',
        left: b.x + 'px',
        top: b.y + 'px',
        width: b.w + 'px',
        height: b.h + 'px',
        textAlign: 'center',
        lineHeight: b.h + 'px',
        whiteSpace: 'pre',
        overflow: 'hidden',
        ...this.appearance(b),
      });
      b.element = span;
      this.layer.appendChild(span);
    }
    if (span.textContent !== b.scram) span.textContent = b.scram;
    const m = pose(b, now);
    span.style.opacity = String(m.opacity);
    span.style.transform = `translate(${m.dx}px,${m.dy}px) scale(${m.scale}) rotate(${m.rot}deg)`;
  }

  private drop(
    now: number,
    w: number,
    h: number,
    settings: TrailSettings,
    dtFrames: number,
    gesture: Gesture,
    pointer?: Reading
  ) {
    const { px, py } = this;
    const last = this.lastDrop;
    const travelled = last.have
      ? Math.hypot(px - last.x, py - last.y)
      : Infinity;
    if (
      last.have &&
      (now - last.t < settings.dropMs ||
        (gesture !== 'stop' && travelled < settings.minTravel))
    )
      return;
    // Only accepted pointer drops advance the rotation. Keep stops as words.
    const previous = this.previousPointer;
    const moving = pointer && gesture !== 'stop';
    const due = (this.pointerDrops + 1) % TELEMETRY_EVERY === 0;
    let text: string;
    const reading =
      !!moving &&
      !!previous &&
      due &&
      (pointer.x !== previous.x || pointer.y !== previous.y);
    if (reading) {
      const index =
        Math.floor(this.pointerDrops / TELEMETRY_EVERY) % readings.length;
      text = readings[index](pointer, previous);
    } else {
      if (this.pending?.gesture !== gesture)
        this.pending = { gesture, text: this.nextWord(gesture) };
      text = this.pending.text;
    }
    const bw = Math.min(w, Math.ceil(text.length * this.charW) + PAD_X * 2);
    const bh = FONT_PX + PAD_Y * 2;
    const x = Math.max(0, Math.min(w - bw, px - bw / 2));
    const center = Math.max(0, Math.min(h - bh, py - bh / 2));
    // Retracing a stroke or stopping often lands on an existing badge.
    const row = bh + GAP;
    const offsets =
      gesture === 'stop' || gesture === 'turn' || gesture === 'shake'
        ? [0, -row, row, -2 * row, 2 * row]
        : [0];
    const offset = offsets.find(
      d =>
        center + d >= 0 &&
        center + d + bh <= h &&
        !this.live.some(b => hits(x, center + d, bw, bh, b))
    );
    if (offset === undefined) return;
    const y = center + offset;

    this.pending = undefined;
    if (moving && (!due || reading)) this.pointerDrops++;
    this.previousPointer = pointer;
    this.stopped = gesture === 'stop';
    const vx = this.prevPx >= 0 ? px - this.prevPx : 0;
    const vy = this.prevPy >= 0 ? py - this.prevPy : 0;
    const speed = Math.hypot(vx, vy) / Math.max(0.25, dtFrames);
    let dx = vx;
    let dy = this.prevPy >= 0 ? vy : -1;
    const dm = Math.hypot(dx, dy) || 1;
    dx /= dm;
    dy /= dm;
    const intensity =
      INTENSITY_FLOOR +
      (1 - INTENSITY_FLOOR) * Math.max(0, Math.min(1, speed / SPEED_FULL));

    const cx = x + bw / 2;
    const cy = y + bh / 2;
    for (const b of this.live) {
      const ox = b.x + b.w / 2 - cx;
      const oy = b.y + b.h / 2 - cy;
      const d = Math.hypot(ox, oy) || 1;
      if (d >= REPEL_RANGE) continue;
      const push = REPEL_PX * (1 - d / REPEL_RANGE);
      b.tgtX += (ox / d) * push;
      b.tgtY += (oy / d) * push;
    }

    this.live.push({
      x,
      y,
      w: bw,
      h: bh,
      text,
      phase: (this.startPhase + this.seq++ / 15) % 1,
      intensity,
      born: now,
      dirX: dx,
      dirY: dy,
      exitRot: (this.random() < 0.5 ? -1 : 1) * (4 + this.random() * 5),
      seed: this.random() * 1000,
      depth: 0,
      reading,
      scram: text,
      offX: 0,
      offY: 0,
      tgtX: 0,
      tgtY: 0,
    });

    this.lastDrop = { t: now, x: px, y: py, have: true };
  }
}

function pose(b: Badge, now: number) {
  const m = badgeMotion(b, now);
  m.dx += b.offX;
  m.dy += b.offY;
  m.opacity *= 1 - b.depth * 0.12;
  m.scale *= 1 - b.depth * 0.06;
  return m;
}

/** Fixed-step badge simulation for deterministic playback without a DOM. */
export function createBadgeSimulation(
  options: Omit<TrailSettings, 'ghost'> & {
    width: number;
    height: number;
    theme: BadgeTrailTheme;
    seed: number;
  }
) {
  let seed = options.seed;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const engine = new BadgeTrailEngine(null, [], FONT_PX * 0.6, random);
  engine.setAppearance(options.theme, 'rounded');
  const settings = { ...options, ghost: false };
  return (point: (Reading & { down: boolean }) | null) => {
    engine.advance(
      1 / 60,
      options.width,
      options.height,
      point && { ...point, pointer: point },
      settings
    );
    return engine.snapshot();
  };
}
