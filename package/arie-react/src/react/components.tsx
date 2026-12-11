import React, { useRef } from 'react';
import type { ArieFrame } from '../core/types';
import { useArieCursor } from './compat';
import { shallowEqual, useArieFrame, useArieMotion } from './hooks';

export type CoordinateSpace = 'client' | 'page' | 'screen';

const selectors: Record<CoordinateSpace, (f: ArieFrame) => [number, number]> = {
  client: f => [Math.round(f.pointer.x), Math.round(f.pointer.y)],
  page: f => [Math.round(f.pointer.pageX), Math.round(f.pointer.pageY)],
  screen: f => [Math.round(f.pointer.screenX), Math.round(f.pointer.screenY)],
};

/** Renders `x, y` for the chosen coordinate space. */
export const Arie = ({ space = 'client' }: { space?: CoordinateSpace }) => {
  const [x, y] = useArieFrame(selectors[space], shallowEqual);
  return (
    <>
      {x}, {y}
    </>
  );
};

export const ArieCursorPosition = () => {
  const { xValue, yValue } = useArieCursor();
  return (
    <>
      <p>X: {xValue}</p>
      <p>Y: {yValue}</p>
    </>
  );
};

const selectXY = (f: ArieFrame) => ({
  x: Math.round(f.pointer.x),
  y: Math.round(f.pointer.y),
});

export const AriePosition = () => {
  const position = useArieFrame(selectXY, shallowEqual);
  return <>{JSON.stringify(position)}</>;
};

export interface ArieDotProps {
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

/** A fixed-position dot that follows the pointer. Animated without React renders. */
export const ArieDot = ({
  size = 10,
  color = 'currentColor',
  className,
  style,
}: ArieDotProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useArieMotion(
    ref,
    ({ frame: { pointer } }) => ({
      transform: { x: pointer.x - size / 2, y: pointer.y - size / 2 },
      opacity: pointer.inside ? 1 : 0,
    }),
    { target: false }
  );
  return (
    <div
      ref={ref}
      aria-hidden
      className={className}
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        pointerEvents: 'none',
        opacity: 0,
        willChange: 'transform',
        ...style,
      }}
    />
  );
};
