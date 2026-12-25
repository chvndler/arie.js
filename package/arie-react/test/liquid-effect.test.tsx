import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it } from 'vitest';
import { ArieProvider, Liquid, type LiquidOptions } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(cleanup);

it('isolates liquid filters and skips zero-strength or zero-blur layers', () => {
  const html = renderToString(
    <>
      <Liquid>one</Liquid>
      <Liquid mode="goo">two</Liquid>
      <Liquid strength={0}>three</Liquid>
      <Liquid blur={0}>four</Liquid>
    </>
  );
  const ids = Array.from(html.matchAll(/<filter id="([^"]+)"/g), m => m[1]);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  expect(html.match(/<feImage/g)).toHaveLength(1);
});

it('tracks the local pointer in Spot and retains children across switches', () => {
  const loop = createTestBus();
  const view = (options: LiquidOptions) => (
    <ArieProvider bus={loop.bus}>
      <Liquid {...options}>
        <span>ink</span>
      </Liquid>
    </ArieProvider>
  );
  const { container, rerender, getByText } = render(view({}));
  const child = getByText('ink');
  stubRect(container.firstElementChild as HTMLElement, {
    left: 10,
    top: 20,
    width: 400,
    height: 300,
  });
  pointer('move', 180, 160);
  loop.flush();
  const mask = container.querySelector('feImage');
  expect(mask?.getAttribute('x')).toBe('50');
  expect(mask?.getAttribute('y')).toBe('20');
  rerender(view({ mode: 'goo', blur: 20 }));
  expect(container.querySelector('feImage')).toBeNull();
  expect(
    container.querySelector('feGaussianBlur')?.getAttribute('stdDeviation')
  ).toBe('10');
  rerender(view({ enabled: false }));
  expect(container.querySelector('filter')).toBeNull();
  expect(getByText('ink')).toBe(child);
});
