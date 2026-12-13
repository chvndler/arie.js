import { act, cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, RansomNote, type RansomNoteProps } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const rect = { left: 0, top: 0, width: 400, height: 300 };
function setup(props: RansomNoteProps = {}) {
  vi.useFakeTimers();
  const loop = createTestBus();
  const view = (settings: RansomNoteProps) => (
    <ArieProvider bus={loop.bus}>
      <RansomNote phrases={['ABC', 'XYZ']} holdMs={1000} {...settings} />
    </ArieProvider>
  );
  const { getByRole, rerender, unmount } = render(view(props));
  const host = getByRole('img');
  stubRect(host, rect);
  const flush = () =>
    act(() => {
      loop.flush();
    });
  flush();
  const text = () => host.textContent?.toUpperCase();
  return {
    loop,
    host,
    text,
    flush,
    unmount,
    update: (next: RansomNoteProps) => {
      rerender(view(next));
      flush();
    },
  };
}
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it('produces stable server-rendered cuts and a readable label', () => {
  const html = (seed: number) =>
    renderToString(<RansomNote phrases={['  ', 'On paper']} seed={seed} />);
  expect(html(7)).toContain('aria-label="On paper"');
  expect(html(7)).toContain('polygon(');
  expect(html(7)).toBe(html(7));
  expect(html(8)).not.toBe(html(7));
});

it('crossfades with two lines and cycles without keeping the bus awake', () => {
  const { text, loop, unmount } = setup();
  expect(loop.pending()).toBe(false);
  expect(text()).toBe('ABC');
  advance(1000);
  expect(text()).toBe('ABCXYZ');
  advance(240);
  expect(text()).toBe('XYZ');
  advance(1150);
  expect(text()).toBe('ABC');
  unmount();
  expect(loop.bus.attached).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});

it('settles a swap on hover and resumes after leaving', () => {
  const { text, flush, host, update } = setup();
  advance(1000);
  pointer('move', 100, 100);
  flush();
  advance(4000);
  expect(text()).toBe('XYZ');
  expect(host.querySelector('[style*="opacity: 0"]')).toBeNull();
  pointer('move', 500, 100);
  flush();
  advance(1240);
  expect(text()).toBe('ABC');
  update({ paused: true });
  advance(4000);
  expect(text()).toBe('ABC');
});

it('cancels timers outside the viewport and resumes on return', () => {
  const { host, text, loop, flush } = setup();
  stubRect(host, { ...rect, top: 2000 });
  loop.bus.invalidate();
  flush();
  advance(4000);
  expect(text()).toBe('ABC');
  expect(vi.getTimerCount()).toBe(0);
  stubRect(host, rect);
  loop.bus.invalidate();
  flush();
  advance(1240);
  expect(text()).toBe('XYZ');
});

it('keeps a single phrase static', () => {
  const { text } = setup({ phrases: ['One'] });
  expect(text()).toBe('ONE');
  expect(vi.getTimerCount()).toBe(0);
});

it('shows the first phrase without timers under reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { text, loop } = setup();
  expect(text()).toBe('ABC');
  expect(loop.pending()).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});
