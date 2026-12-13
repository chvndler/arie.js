import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { clamp } from '../../core';
import { watchStage } from '../canvas-stage';
import { useArieBus } from '../context';
import { composeLine, hashSeed } from './compose';
import { RansomLine, OUT_MS } from './line';
import { CROSS_OVERLAP, GROUND, JITTER, PHRASES, REVEAL_HOLD } from './params';

export interface RansomNoteProps {
  phrases?: readonly string[];
  seed?: number;
  jitter?: number;
  holdMs?: number;
  paused?: boolean;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

type Phase = 'hold' | 'swap' | 'reveal';
interface Scene {
  index: number;
  phase: Phase;
  instant: boolean;
}

export function RansomNote({ phrases = PHRASES, ...props }: RansomNoteProps) {
  const lines = phrases.map(text => text.trim()).filter(Boolean);
  const copy = lines.length ? lines : PHRASES;
  return <Sequence key={JSON.stringify(copy)} phrases={copy} {...props} />;
}

function createCycle(
  count: number,
  holdMs: number,
  setScene: Dispatch<SetStateAction<Scene>>
) {
  let timer: number | undefined;
  let mode: 'running' | 'paused' | 'reduced' | 'suspended' = 'suspended';
  const hold = clamp(holdMs, 500, 30000);
  // Wake only at scene changes. CSS handles the individual scraps.
  function schedule(phase: Phase, ms: number) {
    timer = window.setTimeout(() => {
      if (mode !== 'running' || document.hidden) return;
      setScene(prev => ({
        index: phase === 'swap' ? (prev.index + 1) % count : prev.index,
        phase,
        instant: false,
      }));
      if (phase === 'swap') schedule('reveal', CROSS_OVERLAP);
      else if (phase === 'reveal') schedule('hold', OUT_MS - CROSS_OVERLAP);
      else schedule('swap', hold - (OUT_MS - CROSS_OVERLAP));
    }, ms);
  }
  function suspend() {
    mode = 'suspended';
    window.clearTimeout(timer);
  }
  return {
    suspend,
    sync(reduced: boolean, paused: boolean) {
      const next = reduced
        ? 'reduced'
        : paused || count === 1
          ? 'paused'
          : 'running';
      if (next === mode) return;
      window.clearTimeout(timer);
      mode = next;
      setScene(prev => {
        const index = reduced ? 0 : prev.index;
        return prev.instant && prev.index === index
          ? prev
          : { index, phase: 'hold', instant: true };
      });
      if (mode === 'running') schedule('swap', hold);
    },
    destroy() {
      suspend();
    },
  };
}

function Sequence({
  phrases,
  seed = 0,
  jitter = 1,
  holdMs = REVEAL_HOLD,
  paused = false,
  alt,
  className,
  style,
}: RansomNoteProps & { phrases: readonly string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const bus = useArieBus();
  const count = phrases.length;
  const [scene, setScene] = useState<Scene>({
    index: 0,
    phase: 'hold',
    instant: true,
  });
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const cycle = createCycle(count, holdMs, setScene);
    const syncVisibility = () => {
      if (document.hidden) cycle.suspend();
      else bus.invalidate();
    };
    document.addEventListener('visibilitychange', syncVisibility);
    const release = watchStage(
      bus,
      host,
      (frame, _target, active) => {
        if (!document.hidden) cycle.sync(frame.reducedMotion, active || paused);
      },
      cycle.suspend
    );
    return () => {
      cycle.destroy();
      release();
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [bus, count, paused, holdMs]);

  const previous = (scene.index + count - 1) % count;
  const visible =
    scene.phase === 'hold' ? [scene.index] : [previous, scene.index];
  return (
    <div
      ref={ref}
      role="img"
      aria-label={alt ?? phrases.join(', ')}
      className={className}
      style={{
        position: 'relative',
        containerType: 'inline-size',
        width: '100%',
        aspectRatio: '1344 / 620',
        overflow: 'hidden',
        userSelect: 'none',
        background: GROUND,
        ...style,
      }}
    >
      {visible.map(index => (
        <NoteLine
          key={index}
          text={phrases[index]}
          seed={seed}
          jitter={jitter}
          outgoing={index !== scene.index}
          scene={scene}
        />
      ))}
    </div>
  );
}

function NoteLine({
  text,
  seed,
  jitter,
  outgoing,
  scene,
}: {
  text: string;
  seed: number;
  jitter: number;
  outgoing: boolean;
  scene: Scene;
}) {
  const placed = useMemo(() => {
    const amount = clamp(jitter, 0, 2);
    return composeLine(text, hashSeed(text) ^ seed, {
      rot: JITTER.rot * amount,
      dy: JITTER.dy * amount,
      scale: JITTER.scale * amount,
      gap: JITTER.gap * amount,
    });
  }, [text, seed, jitter]);
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <RansomLine
        placed={placed}
        instant={scene.instant}
        direction={outgoing ? 'out' : 'in'}
        revealed={!outgoing && scene.phase !== 'swap'}
      />
    </div>
  );
}
