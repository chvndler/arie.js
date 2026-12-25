import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, BadgeTrail, type BadgeTrailProps } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const rect = { left: 0, top: 0, width: 400, height: 300 };
function setup(props: BadgeTrailProps = {}) {
  const loop = createTestBus();
  const view = (settings: BadgeTrailProps) => (
    <ArieProvider bus={loop.bus}>
      <BadgeTrail {...settings} />
    </ArieProvider>
  );
  const { getByRole, rerender, unmount } = render(view(props));
  const host = getByRole('img');
  stubRect(host, rect);
  const layer = host.lastElementChild as HTMLElement;
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) loop.flush();
  };
  step();
  return {
    host,
    layer,
    loop,
    step,
    unmount,
    update: (next: BadgeTrailProps) => {
      rerender(view(next));
      step();
    },
  };
}

it('provides readable server markup and honors reduced motion', () => {
  const html = renderToString(
    <BadgeTrail alt="Terms" words={['One', 'Two']} />
  );
  expect(html).toContain('aria-label="Terms"');
  expect(html).toContain('ONE');
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { host, layer, loop, step } = setup();
  pointer('move', 150, 100);
  step(60);
  expect(host.querySelectorAll('span')).toHaveLength(4);
  expect(layer.childElementCount).toBe(0);
  expect(loop.pending()).toBe(false);
});

it('resolves custom words, skips overlapping drops and sleeps when stationary', () => {
  const { layer, loop, step } = setup({
    words: ['Arie'],
    ghost: false,
    minTravel: 1,
  });
  expect(loop.pending()).toBe(false);
  pointer('move', 90, 90);
  step(10);
  expect(layer.textContent).toBe('ARIE');
  pointer('move', 100, 90);
  step(5);
  expect(layer.childElementCount).toBe(1);
  pointer('move', 200, 90);
  step(5);
  expect(layer.childElementCount).toBe(2);
  step(80);
  expect(layer.childElementCount).toBe(0);
  expect(loop.pending()).toBe(false);
});

it('respects time, distance and count limits', () => {
  const { layer, step } = setup({
    ghost: false,
    dropMs: 160,
    minTravel: 90,
    maxLive: 2,
    words: ['X'],
  });
  pointer('move', 20, 30);
  step(2);
  pointer('move', 140, 30);
  step(2);
  expect(layer.childElementCount).toBe(1);
  pointer('move', 70, 30);
  step(10);
  expect(layer.childElementCount).toBe(1);
  pointer('move', 140, 30);
  step(12);
  pointer('move', 300, 30);
  step(4);
  expect(layer.childElementCount).toBe(2);
});

it('hands control back to the idle path after leaving, freezes, and cleans up', () => {
  const { host, layer, step, loop, update, unmount } = setup();
  step(25);
  expect(layer.childElementCount).toBeGreaterThan(0);
  pointer('move', 130, 120);
  step(80);
  expect(layer.childElementCount).toBe(0);
  pointer('move', 420, 120);
  step(30);
  expect(layer.childElementCount).toBe(0);
  step(32);
  expect(layer.childElementCount).toBeGreaterThan(0);
  update({ paused: true });
  const frozen = layer.innerHTML;
  step(60);
  expect(layer.innerHTML).toBe(frozen);
  expect(loop.pending()).toBe(false);
  update({ paused: false });
  expect(loop.pending()).toBe(true);
  stubRect(host, { ...rect, top: 2000 });
  loop.bus.invalidate();
  step();
  expect(loop.pending()).toBe(false);
  unmount();
  expect(loop.bus.attached).toBe(false);
  expect(layer.childElementCount).toBe(0);
});

it('places one stop word at the end of a flick, then sleeps', () => {
  const { layer, step, loop } = setup({ ghost: false });
  pointer('move', 50, 80);
  step(4);
  pointer('move', 280, 80);
  step(20);
  const words = Array.from(layer.children, b => b.textContent);
  expect(words).toHaveLength(3);
  expect(words[0]).toMatch(/^(CALM|CURIOUS|PATIENT)$/);
  expect(words[1]).toMatch(/^(RESTLESS|ELECTRIC|FEARLESS)$/);
  expect(words[2]).toMatch(/^(HESITANT|STILL|UNSURE)$/);
  step(80);
  expect(layer.childElementCount).toBe(0);
  expect(loop.pending()).toBe(false);
});

it('uses drag words while pressed and respects a custom vocabulary', () => {
  const { host, layer, step, update } = setup({ ghost: false });
  pointer('down', 50, 90, { target: host });
  step(4);
  pointer('move', 230, 90);
  step(12);
  expect(layer.lastElementChild?.textContent).toMatch(
    /^(DETERMINED|FOCUSED|STUBBORN)$/
  );
  update({ words: [' hello '], ghost: false });
  pointer('move', 70, 140);
  step(16);
  expect(layer.lastElementChild?.textContent).toBe('HELLO');
  pointer('up', 70, 140);
});

it('restyles paused badges in place without changing their words or motion', () => {
  const { layer, step, update, loop } = setup();
  step(20);
  const badge = layer.firstElementChild as HTMLElement;
  expect(badge.style.borderRadius).toBe('3px');
  const original = badge.style.background;
  expect(original).toContain('linear-gradient');
  const transform = badge.style.transform;
  const text = badge.textContent;
  update({ paused: true, theme: 'sunset', variant: 'pill' });
  expect(badge.style.borderRadius).toBe('999px');
  expect(badge.style.background).not.toBe(original);
  update({ paused: true, theme: 'tide', variant: 'square' });
  expect(badge.style.borderRadius).toBe('0px');
  expect(layer.firstElementChild).toBe(badge);
  expect(badge.style.transform).toBe(transform);
  expect(badge.textContent).toBe(text);
  expect(loop.pending()).toBe(false);
});

it('renders distinct gradient themes for the static fallback', () => {
  const backgrounds = (['spectrum', 'sunset', 'tide'] as const).map(theme => {
    const html = renderToString(
      <BadgeTrail theme={theme} variant="pill" paused />
    );
    expect(html).toContain('border-radius:999px');
    expect(html).toContain('linear-gradient');
    return html;
  });
  expect(new Set(backgrounds).size).toBe(3);
});

it('captures actual pointer readings on every seventh accepted drop', () => {
  const { layer, step, loop } = setup({
    ghost: false,
    dropMs: 16,
    maxLive: 40,
  });
  const samples: string[] = [];
  for (let i = 0; i < 35; i++) {
    const x = 40 + (i % 5) * 80;
    const y = 270 - Math.floor(i / 5) * 40;
    pointer('move', x, i === 13 ? y - 20 : y);
    step();
    const badge = layer.lastElementChild as HTMLElement;
    if (i === 6)
      expect(badge.textContent).toBe(
        `${Math.round(loop.bus.getFrame().pointer.speed)} PX/S`
      );
    if (badge.style.boxShadow.includes('inset'))
      samples.push(badge.textContent ?? '');
  }
  expect(samples).toEqual([
    expect.stringMatching(/^\d+ PX\/S$/),
    '−14°',
    'X: 40',
    'Y: 70',
    'Δ 80PX',
  ]);
  expect(layer.children[6].textContent).toBe(samples[0]);
});

it('keeps idle motion and custom vocabularies free of synthetic readings', () => {
  const { layer, step, update } = setup({ dropMs: 16 });
  step(120);
  expect(layer.textContent).not.toContain('PX/S');
  expect(
    Array.from(layer.children).some(b =>
      (b as HTMLElement).style.boxShadow.includes('inset')
    )
  ).toBe(false);
  update({ words: ['test'], ghost: false, dropMs: 16 });
  for (let i = 0; i < 10; i++) {
    pointer('move', 40 + (i % 5) * 80, i < 5 ? 30 : 120);
    step();
  }
  step(10);
  expect(layer.textContent).toBe('TEST'.repeat(10));
});
