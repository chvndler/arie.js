import { useEffect, useRef } from 'react';
import { clamp, damp } from '../core';
import { useArieBus } from './context';
import { canvasStyle, watchCanvas, type CanvasProps } from './canvas-stage.js';

export interface SlitScanProps extends CanvasProps {
  src?: string;
  axis?: 'vertical' | 'horizontal';
  slices?: number;
  history?: number;
  paused?: boolean;
  onError?: (error: Error) => void;
}
const width = 480,
  height = 360,
  interval = 1000 / 30;

// A built-in moving source keeps the effect usable without a video asset.
function sphere() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 216;
  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;
  ctx.translate(108, 108);
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fillStyle = '#fff9e7';
  ctx.fillRect(-108, -108, 216, 216);
  ctx.fillStyle = '#ff5028';
  for (let y = -180; y < 200; y += 30) {
    ctx.beginPath();
    ctx.moveTo(-112, y);
    ctx.quadraticCurveTo(0, y - 90, 112, y);
    ctx.lineTo(112, y + 15);
    ctx.quadraticCurveTo(0, y - 75, -112, y + 15);
    ctx.fill();
  }
  return sprite;
}

export function SlitScan({
  src,
  axis = 'vertical',
  slices = 96,
  history = 1200,
  paused = false,
  onError,
  alt = 'Slit-scan animation',
  className,
  style,
}: SlitScanProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  // Changing strip layout or pausing must preserve the recording and playback position.
  const settings = useRef({ axis, slices, history, paused, onError });
  useEffect(() => {
    settings.current = { axis, slices, history, paused, onError };
    bus.invalidate();
  }, [axis, slices, history, paused, onError, bus]);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const video = src ? document.createElement('video') : null;
    let disposed = false,
      failed = false,
      playing = false;
    function fail(error: Error) {
      if (disposed || failed) return;
      failed = true;
      video?.pause();
      bus.invalidate();
      settings.current.onError?.(error);
    }
    if (video && src) {
      video.preload = 'auto';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.onloadeddata = bus.invalidate;
      video.onerror = () => fail(new Error('Could not load SlitScan video'));
      video.src = src;
    }
    function suspend() {
      if (playing) {
        playing = false;
        video?.pause();
      }
    }
    // At most 46 RGBA frames (~30 MiB), allocated as the history fills.
    const capacity = 46;
    const frames: HTMLCanvasElement[] = [];
    const times = new Float64Array(capacity);
    let sprite: HTMLCanvasElement | undefined;
    let head = -1,
      last = -Infinity,
      time = 0,
      influence = 0.72;
    let previous: typeof settings.current | undefined;
    let reduced = false;
    const stop = watchCanvas(
      bus,
      canvas,
      (frame, target, active) => {
        const { axis, slices, history, paused } = settings.current;
        const still = paused || frame.reducedMotion;
        if (still) suspend();
        else if (video && !failed && !playing) {
          playing = true;
          void video.play().catch(error => {
            if (playing && error.name !== 'AbortError') fail(error);
          });
        }
        if (video && !failed && video.readyState < 2) return false;
        if (
          still &&
          previous === settings.current &&
          reduced === frame.reducedMotion &&
          !failed
        )
          return false;
        previous = settings.current;
        reduced = frame.reducedMotion;
        if (!still) time += frame.dt * 1000;
        const useVideo = video && !failed;
        if (
          video &&
          useVideo &&
          (head < 0 || (!still && time - last >= interval - 0.5))
        ) {
          last = time;
          head = (head + 1) % capacity;
          times[head] = time;
          const image = frames[head] ?? document.createElement('canvas');
          if (!frames[head]) {
            image.width = width;
            image.height = height;
            frames.push(image);
          }
          const buffer = image.getContext('2d');
          if (!buffer) return false;
          const scale = Math.max(
            width / video.videoWidth,
            height / video.videoHeight
          );
          const w = video.videoWidth * scale,
            h = video.videoHeight * scale;
          buffer.drawImage(video, (width - w) / 2, (height - h) / 2, w, h);
        }
        ctx.fillStyle = '#151515';
        ctx.fillRect(0, 0, width, height);
        const vertical = axis === 'vertical';
        const length = vertical ? width : height;
        const count = Math.floor(clamp(slices, 1, length));
        if (!still)
          influence = damp(
            influence,
            active ? (vertical ? target.u : target.v) : 0.72,
            12,
            frame.dt
          );
        const delay = frame.reducedMotion
          ? 0
          : clamp(history, 0, 1500) * influence;
        let offset = 0;
        for (let i = 0; i < count; i++) {
          const sample = time - (delay * i) / Math.max(1, count - 1);
          const start = Math.round((i * length) / count),
            size = Math.round(((i + 1) * length) / count) - start;
          const x = vertical ? start : 0,
            y = vertical ? 0 : start,
            w = vertical ? size : width,
            h = vertical ? height : size;
          if (useVideo) {
            // Strips are ordered newest to oldest. Walk the ring once even on slow displays.
            while (
              offset < frames.length - 1 &&
              times[(head - offset + capacity) % capacity] > sample
            )
              offset++;
            const source = frames[(head - offset + capacity) % capacity];
            ctx.drawImage(source, x, y, w, h, x, y, w, h);
          } else {
            // Evaluate the procedural source at the exact strip time without buffering it.
            sprite ??= sphere();
            const left = 132 + 116 * Math.sin(sample * 0.0024),
              top = 72 + 66 * Math.cos(sample * 0.003);
            ctx.drawImage(sprite, x - left, y - top, w, h, x, y, w, h);
          }
        }
        return !still;
      },
      suspend
    );
    return () => {
      disposed = true;
      stop();
      suspend();
      if (video) {
        video.onloadeddata = null;
        video.onerror = null;
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [bus, src]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={alt}
      className={className}
      style={{ ...canvasStyle, ...style }}
    />
  );
}
