export interface Section {
  title: string;
  body: string;
  code?: string;
}
export interface Doc {
  slug: string;
  title: string;
  group: string;
  intro: string;
  sections: Section[];
}
type Entry = [example: string, description: string];
const springs =
  'Both springs start at zero unless you pass an initial value. SpringConfig accepts stiffness (170), damping (26), mass (1) and precision (0.001). Increase stiffness for a faster response or damping for less bounce. Call step with elapsed seconds and a target until resting is true.';
function reference(
  slug: string,
  title: string,
  group: string,
  intro: string,
  entries: Record<string, Entry>
): Doc {
  return {
    slug,
    title,
    group,
    intro,
    sections: Object.entries(entries).map(([title, [code, body]]) => ({
      title,
      body,
      code,
    })),
  };
}
const core = 'Core';
const react = 'React';
export const guides: Doc[] = [
  {
    slug: '',
    group: '',
    title: 'What’s arie.js?',
    intro:
      'arie.js is a collection of interactive components for React. Move a pointer through a word, drag a sphere of cursors or brush a trail of color across an image.',
    sections: [
      {
        title: 'How it works',
        body: 'One animation loop reads pointer movement, scrolling and element positions. Every component sees the same snapshot for each frame. You can drop an effect into a page without setting up a provider.',
      },
      {
        title: 'Your first effect',
        body: 'Install arie-js, then put this client component anywhere you want the lettering to appear. Move across the letters to stretch them.',
        code: "'use client';\n\nimport { ElasticInk } from 'arie-js';\n\nexport default function Title() {\n  return <ElasticInk text=\"arie\" />;\n}",
      },
      {
        title: 'Custom motion',
        body: 'Use hooks to drive your own elements from the same input. For canvas, vanilla JavaScript or another framework, import the underlying functions from arie-js/core.',
      },
    ],
  },
  {
    slug: 'installation',
    group: '',
    title: 'Installation',
    intro:
      'Use React 18.2 or later in the 18.x line, or React 19. The components need no stylesheet. These docs follow the main branch. Liquid, LiquidFilter, LiquidInk, badge telemetry and createBadgeSimulation are pending release after 2.0.0. Use the workspace build to try them.',
    sections: [
      {
        title: 'Install the package',
        body: 'Run this in your app directory.',
        code: 'pnpm add arie-js',
      },
      {
        title: 'React',
        body: 'With Next.js App Router, put the client boundary on the file that imports the component. Give the effect room to fill its parent.',
        code: "'use client';\n\nimport { BadgeTrail } from 'arie-js';\n\nexport default function Trail() {\n  return <BadgeTrail theme=\"tide\" />;\n}",
      },
      {
        title: 'Without React',
        body: 'The core entry point has no React imports. Subscribe to start receiving frames and call the returned function when you’re done.',
        code: "import { getArieBus } from 'arie-js/core';\n\nconst stop = getArieBus().onFrame(({ pointer }) => {\n  console.log(pointer.x, pointer.y);\n});\n\n// On teardown\nstop();",
      },
    ],
  },
];
export const references: Doc[] = [
  reference(
    'hooks',
    'Hooks',
    react,
    'Import hooks from arie-js and call them at the top level of a client component. In these examples, ref is a React ref attached to an HTML element.',
    {
      useArieFrame: [
        'const x = useArieFrame(f => f.pointer.x);',
        'Read an ArieFrame or pass a selector to render only when its result changes. A second argument compares results and defaults to Object.is.',
      ],
      useArieEffect: [
        'useArieEffect(frame => {\n  console.log(frame.scroll.progress);\n});',
        'Run a FrameCallback after input and targets update. Return true to request another frame. The hook unsubscribes on unmount.',
      ],
      useArieTarget: [
        'const { hover, u, v } = useArieTarget(ref);',
        'Track an element or ref and read its TargetState. Local u and v run from 0 to 1.',
      ],
      useArieMotion: [
        'useArieMotion(ref, ({ frame }) => ({\n  transform: { x: frame.reducedMotion ? 0 : frame.pointer.nx * 40 }\n}), { target: false });',
        'Write styles without rendering React on every frame. MotionContext supplies frame, element and target. Return a MotionOutput with transform (string or TransformValues), vars, opacity or active. Set active to true to continue. MotionOptions accepts prefix (arie) and target (the element by default, a stationary wrapper ref, or false to skip measurement).',
      ],
      useArieVars: [
        'useArieVars(ref, { pointer: true, smooth: 12 });',
        'Write CSS properties such as --arie-u and --arie-pointer-x. VarsOptions defaults to target on, pointer and scroll off, prefix arie and smooth 0. Positive smoothing rates ease numeric values per second, excluding angles.',
      ],
      useArieSpring: [
        'const spring = useArieSpring(0, { damping: 20 });\nuseArieEffect(({ dt, pointer }) => {\n  spring.step(dt, pointer.x);\n  return !spring.resting;\n});',
        'Keep a scalar Spring across renders. Initial state and config are read on mount. ' +
          springs,
      ],
      useArieSpring2D: [
        'const point = useArieSpring2D({ x: 0, y: 0 });',
        'Retain a Spring2D for two axes. Call point.step(frame.dt, frame.pointer) inside a frame callback. The second hook argument accepts SpringConfig.',
      ],
      useArieBus: [
        'const bus = useArieBus();',
        'Read the closest ArieProvider bus or fall back to the shared instance.',
      ],
      useIsomorphicLayoutEffect: [
        'useIsomorphicLayoutEffect(() => {\n  ref.current?.focus();\n}, []);',
        'Use React layout effect timing in a browser and effect timing on the server. Accepts an effect with optional cleanup and a dependency list.',
      ],
      shallowEqual: [
        'const xy = useArieFrame(\n  f => [f.pointer.x, f.pointer.y], shallowEqual\n);',
        'Compare the top-level values of two selector results. Useful for freshly allocated tuples or objects.',
      ],
      resolveElement: [
        'const element = resolveElement(ref);',
        'Resolve an ArieTargetRef (element, ref, null or undefined) to an element or null.',
      ],
    }
  ),
  reference(
    'simulation',
    'Badge simulation',
    react,
    'Replay pointer samples without mounting a component. Import this helper from arie-js.',
    {
      createBadgeSimulation: [
        "import { createBadgeSimulation } from 'arie-js';\n\nconst step = createBadgeSimulation({\n  width: 560, height: 420, seed: 137,\n  theme: 'spectrum', telemetry: true,\n  dropMs: 45, minTravel: 14, maxLive: 22,\n});\nconst badges = step({ x: 120, y: 90, speed: 350, down: false });\nstep(null);",
        'All settings are required. Supply stage dimensions in pixels, an integer seed and the BadgeTrail palette, telemetry flag, drop interval, travel threshold and badge limit. Each call advances 1/60 second. Supply pixels and pixels per second, or null to fade out. The returned snapshots include label text, geometry, opacity and colors. Reuse the seed and inputs to reproduce a run.',
      ],
    }
  ),
  reference(
    'bus',
    'Bus and stores',
    core,
    'Import from arie-js/core. A bus collects input, measures tracked elements and delivers one frame to every subscriber.',
    {
      getArieBus: [
        'const bus = getArieBus();',
        'Use the shared instance used by React outside a provider. Read bus.getFrame() for the latest snapshot.',
      ],
      createArieBus: [
        'const bus = createArieBus({ velocitySmoothing: 18 });\nconst handle = bus.track(element);\nconst stop = bus.onFrame(() => {\n  console.log(handle.get().hover);\n});\n\n// On teardown\nstop();\nhandle.release();\nbus.destroy();',
        'Create an isolated ArieBus. ArieBusOptions accepts window (global by default), requestFrame and cancelFrame (browser animation scheduling), and velocitySmoothing (18 per second). Without a window the bus stays idle. Pair each track call with release. Use invalidate() after layout changes and destroy() when finished.',
      ],
      createInitialFrame: [
        'const frame = createInitialFrame(800, 600);',
        'Create a neutral snapshot with the pointer centered in the given width and height. Both default to zero.',
      ],
      createInitialTarget: [
        'const target = createInitialTarget();',
        'Get a neutral TargetState before measuring an element.',
      ],
      computeTarget: [
        'const state = computeTarget(\n  frame.pointer, element.getBoundingClientRect(),\n  frame.viewport.height, false\n);',
        'Calculate element-relative signals from pointer x, y, inside and pressure, a viewport rectangle, viewport height and whether the press started here.',
      ],
      createStore: [
        'const store = createStore(0);\nconst stop = store.subscribe((next, prev) => {\n  console.log(prev, next);\n});\nstore.set(n => n + 1);\nstop();',
        'Create a synchronous store. Pass optional onActive and onIdle callbacks in a second options object for first and last subscriber changes. Object.is suppresses unchanged values.',
      ],
    }
  ),
  reference(
    'springs',
    'Springs',
    core,
    'Import from arie-js/core. ' + springs,
    {
      createSpring: [
        'const spring = createSpring(0, { stiffness: 200 });\nconst value = spring.step(1 / 60, 100);',
        'Animate one number. Read value, velocity and target. Call set(value) to jump and clear velocity.',
      ],
      createSpring2D: [
        'const point = createSpring2D({ x: 0, y: 0 });\npoint.step(1 / 60, { x: 20, y: 10 });',
        'Animate x and y independently with the same optional SpringConfig as the second argument.',
      ],
    }
  ),
  reference(
    'math',
    'Math and geometry',
    core,
    'Import these pure functions from arie-js/core. Examples use a frame pointer and a rectangle with left, top, width and height.',
    {
      clamp: [
        'clamp(1.4, 0, 1)',
        'Limit a number between min and max, which default to 0 and 1.',
      ],
      lerp: [
        'lerp(10, 20, 0.5)',
        'Interpolate from the first value to the second by a fraction.',
      ],
      invLerp: [
        'invLerp(10, 20, 15)',
        'Find the unclamped fraction of a range. Equal endpoints return zero.',
      ],
      mapRange: [
        'mapRange(pointer.x, 0, 800, -1, 1, true)',
        'Map an input interval to an output interval (default 0–1). Set the last argument to false to allow extrapolation.',
      ],
      normalize: [
        'normalize(pointer.x, 800)',
        'Clamp position divided by size to 0–1. A nonpositive size returns 0.5.',
      ],
      round: ['round(1.2345, 2)', 'Round to a decimal count, default 3.'],
      damp: [
        'damp(current, target, 12, frame.dt)',
        'Smooth toward a target with a decay rate per second and elapsed seconds. Higher rates respond faster.',
      ],
      toDegrees: ['toDegrees(Math.PI)', 'Convert radians to degrees.'],
      toRadians: ['toRadians(180)', 'Convert degrees to radians.'],
      wrapAngle: [
        'wrapAngle(-90)',
        'Wrap degrees into the interval from 0 inclusive to 360 exclusive.',
      ],
      polar: [
        'polar(pointer, rectCenter(rect))',
        'Read clockwise degrees from the positive x axis and distance to an origin, default (0, 0).',
      ],
      rectCenter: [
        'rectCenter(rect)',
        'Return the center point of a RectLike.',
      ],
      pointInRect: [
        'pointInRect(pointer, rect)',
        'Check whether a point lies in a rectangle, including the edges.',
      ],
      parallax: [
        'parallax(pointer.nx, 0.5, 40)',
        'Multiply centered input by depth and travel range (40 pixels by default).',
      ],
      magnetic: [
        'magnetic(pointer, rect, { radius: 120, strength: 0.35 })',
        'Return x and y offsets and an active flag. MagneticOptions sets extra reach in pixels (120) and the fraction of pull (0.35, from 0 to 1).',
      ],
      scrub: [
        'scrub(frame.scroll.y, 100, 500)',
        'Get clamped progress from a start offset to an end offset.',
      ],
      viewProgress: [
        'viewProgress(rect, frame.viewport.height)',
        'Measure progress from entering the bottom of the viewport to leaving the top.',
      ],
      stickyProgress: [
        'stickyProgress(rect, frame.viewport.height)',
        'Measure a tall section from top alignment to bottom alignment with the viewport.',
      ],
    }
  ),
  reference(
    'css',
    'CSS output',
    core,
    'Import from arie-js/core. Use the output of a signal helper as input to toCssVars or setCssVars.',
    {
      pointerVars: [
        'pointerVars(frame)',
        'Extract x, y, u, v, nx, ny, angle, distance, vx, vy, speed, pressure and down from a frame.',
      ],
      scrollVars: [
        'scrollVars(frame)',
        'Extract scroll-y, scroll-progress, scroll-velocity and scroll-direction.',
      ],
      targetVars: [
        'targetVars(target)',
        'Extract u, v, nx, ny, angle, distance, hover, pressure, down, progress and sticky from TargetState.',
      ],
      toCssVars: [
        "toCssVars({ x: 12, hover: true }, 'arie')",
        'Build custom properties with an optional prefix (arie). Numbers are unitless and booleans become 1 or 0.',
      ],
      setCssVars: [
        "setCssVars(element, pointerVars(frame), 'arie')",
        'Write changed values directly to the element using the optional prefix (arie).',
      ],
      toTransform: [
        'toTransform({ x: 12, rotate: 15, scale: 1.2 })',
        'Build a CSS transform string. TransformValues accepts x, y, z in pixels, rotate, rotateX, rotateY, skewX and skewY in degrees, and unitless scale, scaleX and scaleY. Empty input returns none.',
      ],
    }
  ),
  reference(
    'legacy',
    'Legacy hooks',
    'Reference',
    'These exports from arie-js keep 1.x code working. Use useArieFrame, useArieTarget or useArieMotion for new work.',
    {
      useArie: [
        "const cursor = useArie(true, 'card', { x: 0, y: 0 });",
        'Return a Cursor with client, screen and page positions, wheel state, event type and SelectedElement. The touch flag is ignored. The optional element ID defaults to null and the local offset defaults to zero.',
      ],
      useArieCursor: [
        'const { xValue, yValue } = useArieCursor();',
        'Read zero-padded coordinate strings.',
      ],
      useArieDot: [
        'const [point, size] = useArieDot({ dotSize: 10 });',
        'Pass optional CursorDot settings to receive a CursorDotPosition and size (default 10).',
      ],
      useAriePosition: [
        'const { x, y } = useAriePosition();',
        'Read viewport coordinates or null values outside the window.',
      ],
      useArieScroll: [
        'const label = useArieScroll();',
        'Format scroll progress as a display string such as SCR: 0.420.',
      ],
    }
  ),
];

export const types = {
  ArieFrame:
    'The snapshot delivered to each callback. Read time in milliseconds, dt in seconds (capped at 0.1), frame count, pointer, scroll, viewport, event and reducedMotion.',
  FrameCallback:
    'Receives an ArieFrame. Return true to keep the loop running or return nothing to allow it to sleep.',
  PointerKind:
    'Mouse, pen or touch as lowercase strings, or an empty string before input.',
  PointerState:
    'Read viewport x/y, pageX/pageY, screenX/screenY, normalized u/v (0–1), centered nx/ny (−1 to 1), angle, distance, velocity vx/vy and speed in pixels per second, pressure, pointerType, down and inside.',
  ScrollState:
    'Read x/y offsets, maxX/maxY, progress and progressX (0–1), vertical velocity, direction and wheel (−1 up, 0 idle initially, 1 down).',
  ViewportState: 'Viewport width and height in pixels.',
  TargetRect:
    'Viewport-relative left, top, width and height for a tracked element.',
  TargetState:
    'Use local x/y, clamped u/v, unclamped nx/ny, angle, distance, hover, pressure, down, rect, progress, sticky and visible from useArieTarget or a tracked handle.',
  ArieBus:
    'Read getFrame(), subscribe to snapshots or use onFrame for writes. Both subscriptions return cleanup functions. Track elements with track(), request updates with invalidate(), inspect attached and call destroy() on an owned bus.',
  ArieBusOptions:
    'Inject window, requestFrame, cancelFrame or velocitySmoothing into createArieBus.',
  TargetHandle:
    'A readable TargetState store. Call release() once for each track() call.',
  Listener: 'A Listener<T> receives the next and previous values of a store.',
  ReadableStore: 'ReadableStore<T> exposes get() and subscribe(listener).',
  Store:
    'Store<T> adds subscriber count size and set(value) or set(previous => next) to the readable store.',
  SpringConfig:
    'Set stiffness, damping, mass and precision for spring hooks and factories.',
  Spring:
    'Scalar state with value, velocity, target, resting, step(dt, target) and set(value).',
  Spring2D:
    'Two Spring instances, x and y, with a shared step and resting flag.',
  Vec2: 'Pair numeric x and y for a point or vector.',
  Polar:
    'Read angle in clockwise degrees from the right and distance in input units.',
  RectLike: 'Supply numeric left, top, width and height to geometry helpers.',
  MagneticOptions: 'Configure radius and strength for magnetic().',
  TransformValues:
    'Pass optional translation, rotation, scale and skew fields to toTransform or MotionOutput.transform.',
  VarValues:
    'Map string keys to numeric, boolean or string values for CSS output.',
  CoordinateSpace: 'Choose client, page or screen for Arie coordinates.',
  ArieTargetRef:
    'Pass a DOM element, a React ref to one, null or undefined to tracking hooks.',
  MotionContext:
    'Read frame, element and a nullable target inside a useArieMotion callback.',
  MotionOutput:
    'Return transform, opacity, vars or active from a motion callback.',
  MotionOptions: 'Select a target and CSS variable prefix for useArieMotion.',
  VarsOptions:
    'Configure target, pointer, scroll, smooth and prefix for useArieVars.',
  LiquidOptions:
    'Shared enabled, mode, radius, strength, blur and threshold settings for Liquid and LiquidFilter.',
  BadgeTrailTheme:
    'Palette name for a trail or simulation. Choose spectrum, sunset or tide.',
  BadgeTrailVariant:
    'Corner style for BadgeTrail. Choose rounded, pill or square.',
  Cursor:
    'Legacy useArie result containing position, scroll, eventType and selectedElement.',
  SelectedElement:
    'Legacy position, boundingRect and isHover fields for the selected element.',
  CursorDot: 'Legacy useArieDot options with optional numeric dotSize.',
  CursorDotPosition: 'Legacy numeric x and y returned in the useArieDot tuple.',
};
