import { act, render, screen } from '@testing-library/react';
import { Profiler, useRef } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  ArieProvider,
  useArie,
  useArieCursor,
  useArieFrame,
  useArieMotion,
  useArieScroll,
  useArieTarget,
  useArieVars,
} from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

const PointerU = () => {
  const u = useArieFrame(f => f.pointer.u);
  return <span data-testid="u">{u}</span>;
};

describe('React adapter', () => {
  it('renders on the server without touching window', () => {
    const html = renderToString(
      <>
        <PointerU />
        <Legacy />
      </>
    );
    expect(html).toContain('0.5');
  });

  it('useArieFrame re-renders from the shared loop', () => {
    const loop = createTestBus();
    render(
      <ArieProvider bus={loop.bus}>
        <PointerU />
      </ArieProvider>
    );
    act(() => {
      pointer('move', 256, 10);
      loop.flush();
    });
    expect(screen.getByTestId('u').textContent).toBe(
      String(256 / window.innerWidth)
    );
  });

  it('useArieTarget tracks an element by ref', () => {
    const loop = createTestBus();
    const Target = () => {
      const ref = useRef<HTMLDivElement>(null);
      const t = useArieTarget(ref);
      return (
        <div ref={ref} data-testid="t">
          {t.hover ? 'hover' : 'idle'}:{t.u.toFixed(2)}
        </div>
      );
    };
    render(
      <ArieProvider bus={loop.bus}>
        <Target />
      </ArieProvider>
    );
    stubRect(screen.getByTestId('t'), {
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    });
    act(() => {
      pointer('move', 25, 50);
      loop.flush();
    });
    expect(screen.getByTestId('t').textContent).toBe('hover:0.25');
  });

  it('useArieMotion and useArieVars write styles without re-rendering', () => {
    const loop = createTestBus();
    let renders = 0;
    const onRender = () => {
      renders += 1;
    };
    const Mover = () => {
      const ref = useRef<HTMLDivElement>(null);
      useArieMotion(
        ref,
        ({ frame }) => ({ transform: { x: frame.pointer.x } }),
        {
          target: false,
        }
      );
      const varsRef = useRef<HTMLDivElement>(null);
      useArieVars(varsRef, { pointer: true });
      return (
        <>
          <div ref={ref} data-testid="m" />
          <div ref={varsRef} data-testid="v" />
        </>
      );
    };
    render(
      <ArieProvider bus={loop.bus}>
        <Profiler id="mover" onRender={onRender}>
          <Mover />
        </Profiler>
      </ArieProvider>
    );
    const before = renders;
    act(() => {
      pointer('move', 40, 10);
      loop.flush();
    });
    expect(screen.getByTestId('m').style.transform).toBe(
      'translate3d(40px, 0px, 0px)'
    );
    const v = screen.getByTestId('v');
    expect(v.style.getPropertyValue('--arie-pointer-x')).toBe('40');
    expect(v.style.getPropertyValue('--arie-u')).not.toBe('');
    expect(renders).toBe(before);
  });
});

function Legacy() {
  const cursor = useArie(true, 'legacy-target');
  const { xValue } = useArieCursor();
  const scroll = useArieScroll();
  return (
    <div>
      <span data-testid="lx">{String(cursor.position.client.x)}</span>
      <span data-testid="ang">
        {String(cursor.selectedElement.position.angle)}
      </span>
      <span data-testid="cx">{xValue}</span>
      <span data-testid="scr">{scroll}</span>
      <div id="legacy-target" />
    </div>
  );
}

describe('1.x compatibility wrappers', () => {
  it('keep the legacy return shapes on top of the bus', () => {
    const loop = createTestBus();
    render(
      <ArieProvider bus={loop.bus}>
        <Legacy />
      </ArieProvider>
    );
    expect(screen.getByTestId('lx').textContent).toBe('null');
    expect(screen.getByTestId('cx').textContent).toBe('00000');
    expect(screen.getByTestId('scr').textContent).toBe('SCR: 0.000');
    act(() => {
      pointer('move', 42, 7);
      loop.flush();
    });
    expect(screen.getByTestId('lx').textContent).toBe('42');
    expect(screen.getByTestId('cx').textContent).toBe('00042');
  });
});
