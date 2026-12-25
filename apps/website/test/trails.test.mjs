import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { pointAt, simulate } from '../src/motion/trails.ts';
import { afterEffects } from '../src/motion/after-effects.ts';

const take = {
  width: 560,
  height: 420,
  seed: 234,
  samples: Array.from({ length: 61 }, (_, i) => ({
    t: i / 60,
    x: 10 + i * 9,
    y: 200 + 150 * Math.sin(i / 8),
    down: false,
  })),
};
const cursor = {
  count: 10,
  size: 25,
  stiffness: 420,
  damping: 28,
  falloff: 0.8,
  stretch: 1,
};
const badge = {
  theme: 1,
  variant: 1,
  telemetry: 1,
  maxLive: 22,
  dropMs: 45,
  minTravel: 14,
};

test('a shared gesture produces stable text, telemetry, transforms and a clean fade', () => {
  const frames = simulate(take, 'badge-trail', badge);
  assert.deepEqual(frames, simulate(take, 'badge-trail', badge));
  assert.ok(frames.flat().some(item => item.outlined));
  assert.deepEqual(frames.at(-1), []);
  assert.ok(
    !simulate(take, 'badge-trail', { ...badge, telemetry: 0 })
      .flat()
      .some(item => item.outlined)
  );
  assert.throws(() => afterEffects(take, frames.slice(-2), 30), /No artwork/);
});
test('cursor starts at the pointer and stretches along its velocity', () => {
  const frames = simulate(take, 'trail', cursor);
  assert.equal(frames[0].length, 10);
  assert.equal(frames[0][9].x, 10);
  assert.ok(frames[15][0].sx > 1);
  assert.ok(frames[15][9].x < frames[15][0].x);
});

// Run the complete downloaded program against a small AE host double.
for (const kind of ['trail', 'badge-trail']) {
  test(
    kind + ' creates native layers, rebases trim times and groups one undo',
    () => {
      const frames = simulate(
        take,
        kind,
        kind === 'trail' ? cursor : badge
      ).slice(12, 60);
      for (const fps of [24, 30, 60]) {
        const shapes = [],
          texts = [],
          positions = [];
        let undo = 0,
          placed;
        class CompItem {
          time = 1;
          duration = 10;
          width = 1920;
          height = 1080;
          layers = {
            add: () => (placed = layer()),
            addNull: layer,
            addShape: () => {
              const l = layer();
              shapes.push(l);
              return l;
            },
            addText: text => {
              texts.push(text);
              return layer();
            },
          };
          openInViewer() {}
        }
        function property(name) {
          return {
            property,
            addProperty: property,
            value: { resetCharStyle() {} },
            setValue() {},
            setValuesAtTimes(times, values) {
              assert.equal(times.length, values.length);
              assert.ok(values.flat().every(Number.isFinite));
              if (name === 'ADBE Position') positions.push(times);
            },
          };
        }
        function layer() {
          return { property, moveToBeginning() {}, setParentWithJump() {} };
        }
        const app = {
          beginUndoGroup() {
            undo++;
          },
          endUndoGroup() {
            undo--;
          },
          project: {
            activeItem: new CompItem(),
            items: {
              addComp(name, w, h, aspect, duration, rate) {
                assert.equal(rate, fps);
                assert.equal(duration, Math.ceil((48 * fps) / 60) / fps);
                return new CompItem();
              },
            },
          },
        };
        runInNewContext(afterEffects(take, frames, fps), {
          app,
          CompItem,
          ParagraphJustification: { CENTER_JUSTIFY: 1 },
          alert: msg => assert.fail(msg),
        });
        assert.equal(undo, 0);
        assert.equal(placed.startTime, 1);
        assert.equal(positions[0][0], 0);
        assert.equal(shapes.length, new Set(frames.flat().map(x => x.id)).size);
        assert.equal(texts.length, kind === 'trail' ? 0 : shapes.length);
      }
    }
  );
}

test('Liquid follows the sampled pointer between events and holds through settling', () => {
  const samples = [
    { t: 0, x: 0, y: 10, down: true },
    { t: 1, x: 20, y: 30, down: false },
  ];
  assert.deepEqual(pointAt(samples, 0.5), { t: 0.5, x: 10, y: 20, down: true });
  assert.deepEqual(pointAt(samples, 2), { ...samples[1], t: 2 });
});
