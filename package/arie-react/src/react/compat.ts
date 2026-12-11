import { useMemo } from 'react';
import { toDegrees } from '../core/math';
import type { ArieFrame } from '../core/types';
import { shallowEqual, useArieFrame, useArieTargetById } from './hooks';

/** @deprecated Legacy shape returned by `useArie()`. Prefer `useArieFrame` / `useArieTarget`. */
export type Cursor = {
  position: {
    client: { x: number | null; y: number | null };
    screen: { x: number | null; y: number | null };
    page: { x: number | null; y: number | null };
  };
  scroll: {
    wheelDown: boolean | null;
    wheelUp: boolean | null;
  };
  eventType: string | null;
  selectedElement: SelectedElement;
};

/** @deprecated See `TargetState`. */
export type SelectedElement = {
  position: {
    /** Legacy angle convention, degrees. */
    angle: number | null;
    x: number | null;
    y: number | null;
  };
  boundingRect: {
    left: number | null;
    top: number | null;
    width: number | null;
    height: number | null;
  };
  isHover: boolean;
};

/** @deprecated */
export interface CursorDot {
  dotSize?: number;
}

/** @deprecated */
export interface CursorDotPosition {
  x: number;
  y: number;
}

const NULL_XY = { x: null, y: null };

const selectLegacyPointer = (f: ArieFrame) => ({
  inside: f.pointer.inside,
  x: f.pointer.x,
  y: f.pointer.y,
  pageX: f.pointer.pageX,
  pageY: f.pointer.pageY,
  screenX: f.pointer.screenX,
  screenY: f.pointer.screenY,
  wheel: f.scroll.wheel,
  event: f.event,
});

/**
 * @deprecated Thin wrapper over the signal bus kept for 1.x code.
 * Use `useArieFrame()` for pointer/scroll and `useArieTarget(ref)` for elements.
 *
 * `touchEnabled` is ignored: Pointer Events cover mouse, pen and touch.
 * `selectedElementId` is looked up once on mount and no longer throws when missing.
 */
export const useArie = (
  _touchEnabled: boolean = true,
  selectedElementId: string | null = null,
  selectedElementOffset: { x: number; y: number } = { x: 0, y: 0 }
): Cursor => {
  const p = useArieFrame(selectLegacyPointer, shallowEqual);
  const target = useArieTargetById(selectedElementId);
  const offsetX = selectedElementOffset.x;
  const offsetY = selectedElementOffset.y;

  return useMemo<Cursor>(() => {
    const tracked = selectedElementId !== null && target.rect.width > 0;
    const relX = tracked && p.inside ? target.x - offsetX : null;
    const relY = tracked && p.inside ? target.y - offsetY : null;
    return {
      position: p.inside
        ? {
            client: { x: p.x, y: p.y },
            screen: { x: p.screenX, y: p.screenY },
            page: { x: p.pageX, y: p.pageY },
          }
        : { client: NULL_XY, screen: NULL_XY, page: NULL_XY },
      scroll: {
        wheelDown: p.wheel === 0 ? null : p.wheel > 0,
        wheelUp: p.wheel === 0 ? null : p.wheel < 0,
      },
      eventType: p.event || null,
      selectedElement: {
        position: {
          x: relX,
          y: relY,
          angle:
            relX === null || relY === null
              ? null
              : toDegrees(Math.atan2(relY, -relX)) + 180,
        },
        boundingRect: tracked
          ? { ...target.rect }
          : { left: null, top: null, width: null, height: null },
        isHover: target.hover,
      },
    };
  }, [p, target, selectedElementId, offsetX, offsetY]);
};

const pad = (n: number, width = 5) =>
  Math.max(0, Math.round(n)).toString().padStart(width, '0');

const selectPaddedXY = (f: ArieFrame) => ({
  xValue: f.pointer.inside ? pad(f.pointer.x) : '00000',
  yValue: f.pointer.inside ? pad(f.pointer.y) : '00000',
});

/**
 * @deprecated Returns zero-padded strings for display. Use
 * `useArieFrame(f => f.pointer)` and format in your component.
 */
export const useArieCursor = (): { xValue: string; yValue: string } =>
  useArieFrame(selectPaddedXY, shallowEqual);

const selectDot = (f: ArieFrame): CursorDotPosition => ({
  x: f.pointer.x,
  y: f.pointer.y,
});

/** @deprecated Use `useArieFrame(f => f.pointer)` or `useArieMotion`. */
export const useArieDot = ({ dotSize = 10 }: CursorDot = {}): [
  CursorDotPosition,
  number,
] => {
  const position = useArieFrame(selectDot, shallowEqual);
  return [position, dotSize];
};

const selectPosition = (f: ArieFrame) =>
  f.pointer.inside ? { x: f.pointer.x, y: f.pointer.y } : NULL_XY;

/** @deprecated Use `useArieFrame(f => f.pointer)`. Returns `null`s until the pointer enters. */
export const useAriePosition = (): { x: number | null; y: number | null } =>
  useArieFrame(selectPosition, shallowEqual);

const selectScrollLabel = (f: ArieFrame) =>
  `SCR: ${f.scroll.progress.toFixed(3)}`;

/**
 * @deprecated Returns a display label like `"SCR: 0.420"`.
 * Use `useArieFrame(f => f.scroll.progress)` for the number.
 */
export const useArieScroll = (): string => useArieFrame(selectScrollLabel);
