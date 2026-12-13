'use client';
import { Card } from '@/components/glaze/ui/card';
import {
  useId,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from 'react';
import { Button } from '@ui-sdk/react/button';
import { LiquidFilter } from 'arie-js';
import { liquidOptions } from '@/presets/liquid';
import type { Params } from '@/presets';
import {
  pointAt,
  simulate,
  type Take,
  type Trail,
  type Item,
} from '@/motion/trails';
import { expressions, liveRig } from '@/motion/live-trails';
import { SyntaxCode } from '@/components/syntax-code';
import { CopyCodeButton } from './copy-code-button';
import { afterEffects } from '@/motion/after-effects';
import { Slider } from './glaze/ui/slider';
import { SegmentedControl } from './glaze/ui/segmented-control';

const limit = 6;
const button = 'glaze-button flat small';
const rates = [24, 30, 60].map(value => ({ value, label: String(value) }));
const modes = ['Editable rig', 'Expressions', 'Keyframes'].map(
  (label, value) => ({ label, value })
);
const seconds = (frame: number) => (frame / 60).toFixed(2) + 's';

function example(): Take {
  return {
    width: 560,
    height: 420,
    seed: 137,
    samples: Array.from({ length: 181 }, (_, i) => {
      const a = (i * Math.PI) / 90;
      return {
        t: i / 60,
        x: 280 - 192 * Math.cos(a),
        y: 210 - 95 * Math.sin(a * 2),
        down: false,
      };
    }),
  };
}

function ExpressionPicker({ kind, params }: { kind: Trail; params: Params }) {
  const [index, select] = useState(0);
  const options = expressions(kind, params);
  const properties = Object.keys(options).map((label, value) => ({
    label,
    value,
  }));
  const property = properties[index].label;
  const code = options[property];
  return (
    <>
      <p className="type-caption">
        Animate Position on a 2D null named <strong>Arie Path</strong>. Stack
        unparented 2D layers directly below it. Option/Alt-click each matching
        stopwatch and paste.
        {kind === 'badge-trail' ? ' Add Opacity for timed drops.' : ''}
      </p>
      <div className="take-row">
        <span id="expression-prop" className="type-label">
          Property
        </span>
        <CopyCodeButton
          tooltipSide="left"
          code={code}
          label={'Copy ' + property + ' expression'}
        />
      </div>
      <SegmentedControl
        labelId="expression-prop"
        value={index}
        options={properties}
        onChange={select}
      />
      <Card variant="code" className="sample">
        <pre tabIndex={0} className="type-code-block">
          <SyntaxCode code={code} />
        </pre>
      </Card>
    </>
  );
}

function Preview({
  take,
  items,
  params,
  frame,
}: {
  take: Take;
  items: Item[];
  params: Params;
  frame: number;
}) {
  const id = 'replay-' + useId().replace(/:/g, '');
  const options = liquidOptions(params);
  const center = pointAt(take.samples, frame / 60);
  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${take.width} ${take.height}`}
      role="img"
      aria-label="Recorded trail"
      className="take-preview"
    >
      {options.enabled && (
        <defs>
          <LiquidFilter id={id} {...options} center={center} />
        </defs>
      )}
      <g filter={options.enabled ? 'url(#' + id + ')' : undefined}>
        {items.map(item => {
          const color =
            'rgb(' + item.color.map(c => Math.round(c * 255)).join(' ') + ')';
          return (
            <g
              key={item.id}
              opacity={item.opacity}
              transform={`translate(${item.x} ${item.y}) rotate(${item.rotation}) scale(${item.sx} ${item.sy})`}
            >
              <rect
                x={-item.width / 2}
                y={-item.height / 2}
                width={item.width}
                height={item.height}
                rx={item.radius}
                fill={item.outlined ? 'none' : color}
                stroke={item.outlined ? color : 'none'}
              />
              {item.text && (
                <text
                  textAnchor="middle"
                  y="3.6"
                  fontSize="11"
                  fill={item.outlined ? color : 'black'}
                >
                  {item.display}
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function Capture({
  finish,
  cancel,
  children,
}: {
  finish: (take: Take) => void;
  cancel: () => void;
  children: ReactNode;
}) {
  const session = useRef<{ take: Take; start: number; id: number } | null>(
    null
  );
  const [elapsed, setElapsed] = useState<number | null>(null);
  function stop() {
    const current = session.current;
    if (!current) return;
    session.current = null;
    const { samples } = current.take;
    const t = Math.min(limit, (performance.now() - current.start) / 1000);
    samples.push({ ...samples[samples.length - 1], t });
    finish(current.take);
  }
  const timeout = useEffectEvent(stop);
  const escape = useEffectEvent(cancel);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!session.current) return;
      const t = (performance.now() - session.current.start) / 1000;
      if (t >= limit) timeout();
      else setElapsed(t);
    }, 50);
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') escape();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  function sample(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const now = performance.now();
    const state = (session.current ??= {
      id: e.pointerId,
      start: now,
      take: {
        width: rect.width,
        height: rect.height,
        seed: Math.floor(Math.random() * 4294967296),
        samples: [],
      },
    });
    if (e.pointerId !== state.id) return;
    const { width, height, samples } = state.take;
    const t = Math.min(limit, (now - state.start) / 1000);
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      if (samples.length) stop();
      else session.current = null;
      return;
    }
    samples.push({ x: x * width, y: y * height, t, down: !!e.buttons });
    if (t >= limit) stop();
  }
  return (
    <>
      <div
        className="stage"
        onPointerMove={sample}
        onPointerDown={sample}
        onPointerUp={e => {
          if (e.isPrimary) stop();
        }}
        onPointerLeave={e => {
          if (e.isPrimary) stop();
        }}
        onPointerCancel={cancel}
      >
        {children}
        <div className="capture-surface" />
      </div>
      <div className="take-row type-caption">
        <span className="record-dot" />
        {elapsed === null
          ? 'Draw up to 6s. Leave to stop.'
          : elapsed.toFixed(1) + ' / 6.0s'}
        <Button className={button} onClick={cancel}>
          Cancel
        </Button>
        {elapsed !== null && (
          <Button className={button} onClick={stop}>
            Stop
          </Button>
        )}
      </div>
    </>
  );
}

export function TrailRecorder({
  kind,
  params,
  take,
  save,
  children,
}: {
  kind: Trail;
  params: Params;
  take: Take | null;
  save: (take: Take | null) => void;
  children: ReactNode;
}) {
  const [armed, arm] = useState(false);
  const [playing, play] = useState(false);
  const [loop, setLoop] = useState(true);
  const [frame, seek] = useState(
    take ? Math.min(36, Math.round(take.samples.at(-1)!.t * 30) + 3) : 0
  );
  const [mode, setMode] = useState(0);
  const [fps, setFps] = useState(30);
  const [error, setError] = useState('');
  const frames = useMemo(
    () => (take ? simulate(take, kind, params) : []),
    [take, kind, params]
  );
  const [start, setStart] = useState(0),
    [end, setEnd] = useState<number | null>(null);
  const last = end ?? frames.length - 1;
  const duration = Math.ceil(((last - start + 1) * fps) / 60) / fps;
  const clock = useRef(0);
  function begin(from: number) {
    clock.current = performance.now() - (from * 1000) / 60;
    play(true);
  }
  useEffect(() => {
    if (!playing) return;
    let raf: number;
    function tick(now: number) {
      const next = Math.floor(((now - clock.current) * 60) / 1000);
      if (next > last) {
        if (!loop) {
          seek(last);
          play(false);
          return;
        }
        clock.current = now - (start * 1000) / 60;
        seek(start);
      } else seek(Math.max(start, next));
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, loop, start, last]);
  function finish(next: Take | null) {
    save(next);
    arm(false);
    setStart(0);
    setEnd(null);
    setError('');
    play(false);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    seek(
      next && still
        ? Math.min(18, Math.round(next.samples.at(-1)!.t * 30) + 3)
        : 0
    );
    if (next && !still) begin(0);
  }
  function download() {
    const rig = mode === 0;
    if (!rig && !take) return;
    try {
      const script = rig
        ? liveRig(
            kind,
            params,
            take ?? example(),
            start / 60,
            take ? last / 60 : undefined
          )
        : afterEffects(take!, frames.slice(start, last + 1), fps);
      const url = URL.createObjectURL(
        new Blob([script], { type: 'text/plain;charset=utf-8' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'arie-' + kind + (rig ? '-rig' : '') + '.jsx';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setError('');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Unable to export this recording.'
      );
    }
  }
  if (armed)
    return (
      <Capture finish={finish} cancel={() => arm(false)}>
        {children}
      </Capture>
    );
  const record = (
    <Button
      className={button}
      onClick={() => {
        play(false);
        arm(true);
      }}
    >
      <span className="record-dot" />
      Record
    </Button>
  );
  return (
    <>
      <div className="stage">
        {take ? (
          <Preview
            frame={frame}
            params={params}
            take={take}
            items={frames[frame] ?? []}
          />
        ) : (
          children
        )}
      </div>
      {!take ? (
        <div className="take-row type-label">
          <span>Motion path</span>
          <div className="take-actions">
            {record}
            <Button className={button} onClick={() => finish(example())}>
              Try sample
            </Button>
          </div>
        </div>
      ) : (
        <div className="take-editor">
          <div className="take-row type-caption">
            <Button
              className={button}
              onClick={() =>
                playing ? play(false) : begin(frame >= last ? start : frame)
              }
            >
              {playing ? 'Pause' : 'Play'}
            </Button>
            <Slider
              label="Playback"
              min={start}
              max={last}
              step={1}
              value={frame}
              format={n => seconds(n) + ' / ' + seconds(last)}
              onValueChange={value => {
                play(false);
                seek(value);
              }}
            />
            <Button
              className={button}
              aria-pressed={loop}
              onClick={() => setLoop(!loop)}
            >
              Loop
            </Button>
          </div>
          <div className="take-row">
            {record}
            <Button
              className={button}
              disabled={frame >= last}
              onClick={() => {
                play(false);
                setStart(frame);
              }}
            >
              Set in
            </Button>
            <Button
              className={button}
              disabled={frame <= start}
              onClick={() => {
                play(false);
                setEnd(frame);
              }}
            >
              Set out
            </Button>
            <Button
              className={button}
              disabled={!start && end === null}
              onClick={() => {
                setStart(0);
                setEnd(null);
              }}
            >
              Reset trim
            </Button>
            <Button
              className={button}
              onClick={() => finish(null)}
              title="Clear recording and return to live motion"
            >
              Clear
            </Button>
          </div>
          <p className="type-caption">
            <a href={kind === 'trail' ? '#badge-trail' : '#trail'}>
              Try this motion with{' '}
              {kind === 'trail' ? 'Badge Trail' : 'Cursor Trail'}
            </a>
          </p>
        </div>
      )}
      <div className="take-editor ae-export">
        <div className="take-row">
          <span id="export-mode" className="type-label">
            After Effects
          </span>
          <SegmentedControl
            labelId="export-mode"
            options={modes}
            value={mode}
            onChange={next => {
              setMode(next);
              setError('');
            }}
          />
        </div>
        {!!params.liquid && (
          <p className="type-caption">
            Liquid appears in the preview and React export only.
          </p>
        )}
        {mode === 1 ? (
          <ExpressionPicker kind={kind} params={params} />
        ) : mode === 0 ? (
          <>
            <p className="type-caption">
              Select one 2D layer to repeat it{' '}
              {kind === 'trail' ? params.count : params.maxLive} times in total,
              or select several in timeline order. Run the script via File →
              Scripts → Run Script File.
            </p>
            <div className="take-row">
              <span className="type-caption">
                {take ? 'Trimmed gesture' : 'Figure eight'} · Live controls
              </span>
              <Button
                className="glaze-button glass glass-ink small"
                onClick={download}
              >
                Download rig .jsx
              </Button>
            </div>
          </>
        ) : take ? (
          <>
            <div className="take-row">
              <span id="take-rate" className="type-label">
                FPS
              </span>
              <SegmentedControl
                labelId="take-rate"
                options={rates}
                value={fps}
                onChange={setFps}
              />
              <Button
                className="glaze-button glass glass-ink small"
                onClick={download}
              >
                Download .jsx
              </Button>
            </div>
            <p className="type-caption">
              In After Effects, choose File → Scripts → Run Script File. Adds a{' '}
              {duration.toFixed(2)}s comp at the active playhead.
            </p>
          </>
        ) : (
          <p className="type-caption">
            Record a gesture or try the sample to export a new composition with
            keyframes.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </>
  );
}
