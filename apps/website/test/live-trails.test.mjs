import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { expressions, liveRig } from '../src/motion/live-trails.ts';

const params = {
  count: 4,
  stiffness: 420,
  damping: 28,
  falloff: 0.8,
  stretch: 0.6,
  maxLive: 3,
  dropMs: 45,
};
const take = {
  width: 400,
  height: 300,
  samples: [
    { x: 0, y: 150, t: 0 },
    { x: 200, y: 150, t: 1 },
    { x: 200, y: 150, t: 1.5 },
    { x: 400, y: 150, t: 2 },
  ],
};

class AVLayer {
  hasVideo = true;
  transforms = new Map();
  effects = [];
  constructor(index) {
    this.index = index;
  }
  duplicate() {
    return new AVLayer(this.index + 1);
  }
  moveAfter() {}
  property(group) {
    if (group === 'ADBE Effect Parade')
      return {
        property: name => this.effects.find(e => e.name === name),
        addProperty: () => {
          const effect = {
            property: () => ({ setValue: v => (effect.value = v) }),
          };
          this.effects.push(effect);
          return effect;
        },
      };
    return {
      property: key => {
        if (!this.transforms.has(key))
          this.transforms.set(key, {
            canSetExpression: true,
            expression: '',
            valueAtTime: () => [10, 20, 0],
            setValuesAtTimes(times, points) {
              this.times = times;
              this.points = points;
              this.numKeys = times.length;
            },
            keyInSpatialTangent: () => [0, 0, 0],
            setSpatialAutoBezierAtKey() {},
            setSpatialTangentsAtKey(i, tangent) {
              assert.equal(tangent.length, 3);
            },
            setInterpolationTypeAtKey() {},
          });
        return this.transforms.get(key);
      },
    };
  }
}
function install(kind, layers) {
  const warnings = [];
  let undo = 0,
    driver;
  class CompItem {
    selectedLayers = layers;
    time = 2;
    width = 800;
    height = 600;
    layers = { addNull: () => (driver = new AVLayer(1)) };
  }
  const app = {
    project: { activeItem: new CompItem() },
    beginUndoGroup() {
      undo++;
    },
    endUndoGroup() {
      undo--;
    },
  };
  runInNewContext(liveRig(kind, params, take, 0.5, 1.75), {
    app,
    AVLayer,
    CompItem,
    alert: m => warnings.push(m),
    KeyframeInterpolationType: { LINEAR: 1 },
  });
  assert.equal(undo, 0);
  return { driver, warnings };
}

for (const kind of ['trail', 'badge-trail']) {
  test(
    kind + ' expressions use only a named driver and the preset defaults',
    () => {
      const code = expressions(kind, params);
      assert.match(code.Position, /thisComp.layer\("Arie Path"\)/);
      assert.doesNotMatch(
        Object.values(code).join(''),
        /ARIE_ORIGIN|undefined|NaN|Arie Driver/
      );
      if (kind === 'trail') assert.match(code.Position, /420/);
      else assert.match(code.Opacity, /45/);
    }
  );
  test(
    kind +
      ' installs one controller, preserves the pause and rebases trim times',
    () => {
      const layers = [new AVLayer(2)];
      const { driver, warnings } = install(kind, layers);
      assert.deepEqual(warnings, []);
      assert.equal(layers.length, kind === 'trail' ? 4 : 3);
      const position = driver.transforms.get('ADBE Position');
      assert.deepEqual(Array.from(position.times), [2, 2.5, 3, 3.25]);
      assert.deepEqual(
        Array.from(position.points, p => p[0]),
        [200, 400, 400, 600]
      );
      layers.forEach((layer, i) => {
        assert.equal(layer.effects[1].value, i + 1);
        assert.match(
          layer.transforms.get('ADBE Position').expression,
          /value - \[10,20\]/
        );
      });
      assert.equal(install(kind, layers).driver, undefined);
    }
  );
}

test('sorts existing artwork and rejects the whole selection before overwriting an expression', () => {
  const a = new AVLayer(7),
    b = new AVLayer(2);
  b.property('ADBE Transform Group').property('ADBE Scale').expression =
    'value';
  const { driver, warnings } = install('trail', [a, b]);
  assert.equal(driver, undefined);
  assert.match(warnings[0], /Scale/);
  assert.equal(a.effects.length, 0);
  b.transforms.get('ADBE Scale').expression = '';
  const selection = [a, b];
  assert.deepEqual(install('trail', selection).warnings, []);
  assert.equal(selection.length, 2);
  assert.equal(b.effects[1].value, 1);
  assert.equal(a.effects[1].value, 2);
});

test('rejects missing selections, unsupported artwork and trims after the path', () => {
  assert.match(install('trail', []).warnings[0], /select/);
  for (const key of [
    'threeDLayer',
    'locked',
    'parent',
    'isTrackMatte',
    'hasTrackMatte',
  ]) {
    const art = new AVLayer(2);
    art[key] = true;
    assert.equal(install('trail', [art]).driver, undefined);
  }
  assert.throws(() => liveRig('trail', params, take, 2.1), /movement/);
});
