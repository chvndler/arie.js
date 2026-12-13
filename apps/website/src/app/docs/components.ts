import type { ComponentProps, ComponentType } from 'react';
type API = typeof import('arie-js');
type ComponentName = Extract<keyof API, Capitalize<string>>;
type Field = [type: string, fallback: string, description: string];
type Fields = Record<string, Field>;
export interface ComponentDoc {
  summary: string;
  jsx: string;
  note: string;
  preset?: string;
  props: Fields;
}
type ComponentDocs = {
  [K in ComponentName]: ComponentDoc & {
    props: Record<
      keyof ComponentProps<Extract<API[K], ComponentType<never>>>,
      Field
    >;
  };
};

const style: Record<'className' | 'style', Field> = {
  className: ['string', '—', 'CSS class on the root element.'],
  style: ['CSSProperties', '—', 'Inline styles on the root element.'],
};
const alt = (value: string): Field => [
  'string',
  value,
  'Accessible label for the artwork.',
];
const paused: Field = ['boolean', 'false', 'Hold the current frame.'];
const fontFamily: Field = [
  'string',
  'Arial, sans-serif',
  'Load custom fonts before drawing.',
];
const text: Field = ['string', 'required', 'A short, single line of text.'];
const viewBox: Field = [
  '[number, number, number, number]',
  'required with path',
  'SVG origin, width and height. Use positive dimensions.',
];
const ink = {
  ...style,
  text,
  viewBox,
  path: ['string', 'instead of text', 'Path data for a filled SVG shape.'],
  font: [
    'string',
    '900 320px Arial, sans-serif',
    'Canvas font shorthand for text.',
  ],
  alt: alt('text or required with path'),
  radius: ['number', '175', 'Reach in the 1000 × 750 drawing, from 1 to 500.'],
  color: ['string', '#141414', 'Solid ink color.'],
  stiffness: [
    'number',
    '420',
    'Spring response, from 80 to 1000. Higher values follow faster.',
  ],
} satisfies Fields;
const filter = {
  enabled: ['boolean', 'true', 'Set to false to bypass the filter.'],
  mode: [
    "'spot' | 'goo'",
    "'spot'",
    'Limit blending to a circle or cover the whole layer with goo.',
  ],
  radius: ['number', '120', 'Spot radius in pixels. Ignored in goo mode.'],
  strength: ['number', '80', 'Blurred contribution in percent, from 0 to 100.'],
  blur: ['number', '16', 'Blur diameter in pixels. Zero disables blending.'],
  threshold: [
    'number',
    '55',
    'Alpha cutoff from 1 to 100%. Lower values bridge wider gaps.',
  ],
} satisfies Fields;
export const components = {
  ArieFluidType: {
    summary:
      'Pull the edges of letters toward the pointer. Press to stretch them further.',
    jsx: '<ArieFluidType text="ARIE" viscosity={0.6} />',
    note: 'The lettering fits an 800 × 600 canvas. Start with a heavy face so the strokes stay legible as they stretch.',
    preset: 'fluid-type',
    props: {
      text,
      fontFamily,
      fontWeight: ['number', '900', 'Font weight for the letter outlines.'],
      color: ['string', '#141414', 'Letter fill.'],
      radius: ['number', '210', 'Reach in canvas units, from 1 to 800.'],
      strength: ['number', '1', 'Pull intensity from 0 to 2.'],
      viscosity: [
        'number',
        '0.45',
        'Lag from 0 to 1. Raise it for slower movement.',
      ],
      alt: alt('text'),
      ...style,
    },
  },
  BadgeTrail: {
    summary:
      'Leave a trail of words behind the pointer. The built-in vocabulary changes with speed, turns and stops.',
    jsx: '<BadgeTrail theme="tide" variant="pill" dropMs={60} />',
    note: 'Use short labels and a monospace font for consistent spacing. Changing the word list resets the trail. Reduced motion shows up to four static labels.',
    preset: 'badge-trail',
    props: {
      theme: [
        'BadgeTrailTheme',
        "'spectrum'",
        'Choose spectrum, sunset or tide. Faster gestures increase saturation.',
      ],
      variant: [
        'BadgeTrailVariant',
        "'rounded'",
        'Use rounded, pill or square corners.',
      ],
      words: [
        'readonly string[]',
        '[]',
        'Replace gesture labels with one shuffled list. Blank entries are ignored.',
      ],
      telemetry: [
        'boolean',
        'true for built-in words only',
        'Show a pointer reading every seventh moving badge.',
      ],
      dropMs: ['number', '45', 'Minimum interval between drops, 16–1000 ms.'],
      minTravel: [
        'number',
        '14',
        'Minimum travel between drops, 1–300 design pixels.',
      ],
      maxLive: ['number', '22', 'Limit simultaneous badges to 1–64.'],
      ghost: [
        'boolean',
        'true',
        'Play an idle path before input and 600 ms after leaving.',
      ],
      paused,
      alt: alt('A trail of colorful word badges'),
      ...style,
    },
  },
  Chladni: {
    summary:
      'Move grains into the quiet lines of a vibrating plate. Pointer movement changes the pattern along both axes.',
    jsx: '<Chladni frequency={[3, 7]} particles={12000} />',
    note: 'Choose two different frequencies. Equal modes cancel each other out. Reduce the particle count on slower devices.',
    preset: 'chladni',
    props: {
      frequency: [
        '[number, number]',
        '[3, 7]',
        'Horizontal and vertical modes, each from 1 to 16.',
      ],
      particles: ['number', '12000', 'Grain count from 0 to 30000.'],
      amplitude: [
        'number',
        '1',
        'Pointer influence on both modes, from 0 to 3.',
      ],
      color: [
        'string',
        '#fff9e7',
        'Grain color. Set the background through style.',
      ],
      alt: alt('Vibrating sand plate'),
      ...style,
    },
  },
  ElasticInk: {
    summary:
      'Stretch a word or SVG mark under the pointer. Release it to let the shape spring back.',
    jsx: '<ElasticInk text="arie" radius={175} strength={0.55} />',
    note: 'Choose text with an optional font, or supply path, viewBox and alt together. Pressing increases the bulge.',
    preset: 'elastic-ink',
    props: {
      strength: ['number', '0.56', 'Expansion from 0 to 0.88.'],
      ...ink,
    },
  },
  Liquid: {
    summary:
      'Connect nearby shapes while keeping the original details sharp. In spot mode the effect follows the pointer.',
    jsx: '<Liquid mode="spot" radius={120}>\n      <span style={{ fontSize: 80 }}>● ●</span>\n    </Liquid>',
    note: 'Give the wrapper a nonzero size and put its background on a parent. The filter needs transparent gaps between shapes. LiquidOptions contains the six shared filter settings.',
    props: {
      children: ['ReactNode', 'required', 'Transparent artwork to blend.'],
      ...filter,
      ...style,
    },
  },
  LiquidFilter: {
    summary:
      'Define a reusable liquid filter inside an SVG. Apply its ID to a group of shapes.',
    jsx: '<svg viewBox="0 0 100 60">\n      <defs>\n        <LiquidFilter id="ink" mode="goo" />\n      </defs>\n      <g filter="url(#ink)">\n        <circle cx="30" cy="30" r="19" />\n        <circle cx="70" cy="30" r="19" />\n      </g>\n    </svg>',
    note: 'Use a unique ID for each filter. Spot mode uses local SVG coordinates and an embedded image. Your content security policy must allow data images for the spot.',
    props: {
      id: [
        'string',
        'required',
        'Reference this ID in the group’s filter URL.',
      ],
      center: [
        '{ x: number, y: number }',
        '{ x: 0, y: 0 }',
        'Spot center in local SVG units.',
      ],
      maskRef: [
        'Ref<SVGFEImageElement>',
        '—',
        'Access the spot image to update its position directly.',
      ],
      ...filter,
    },
  },
  LiquidInk: {
    summary:
      'Fuse nearby strokes of a word or logo as the pointer passes over them.',
    jsx: '<LiquidInk text="arie" gooeyness={0.65} softness={0.12} />',
    note: 'Use text or a filled path with viewBox and alt. Press to merge more ink. Lower softness to preserve small openings.',
    preset: 'liquid-ink',
    props: {
      gooeyness: ['number', '0.65', 'Amount of merging from 0 to 1.'],
      softness: ['number', '0.12', 'Edge feathering from 0 to 1.'],
      damping: [
        'number',
        '28',
        'Spring friction from 4 to 80. Higher values settle sooner.',
      ],
      ...ink,
    },
  },
  Orbit: {
    summary:
      'Spin a sphere of simulated cursors or send collaborators around a word. Drag and release to throw the scene.',
    jsx: '<Orbit scene="cursors" word="Together" speed={0.8} />',
    note: 'Keep the cursor list stable across renders. Replacing it rebuilds the scene. Both scenes run locally without a presence service.',
    preset: 'orbit',
    props: {
      scene: [
        "'sphere' | 'cursors'",
        "'sphere'",
        'Choose a ring of 26 cursors or three paths around a word.',
      ],
      word: ['string', 'Multiplayer', 'Short label for the cursors scene.'],
      cursors: [
        'readonly (readonly [string, string])[]',
        'scene cast',
        'Pair each name with a CSS color.',
      ],
      speed: ['number', '1', 'Automatic spin from 0 to 3.'],
      force: ['number', '5.2', 'Pointer repulsion from 0 to 12.'],
      friction: ['number', '1.25', 'Throw resistance from 0.1 to 6.'],
      ringColor: ['string', '#6B3EB5', 'Ring tint in the sphere scene.'],
      paused,
      alt: alt('scene description'),
      ...style,
    },
  },
  PixelDissolve: {
    summary:
      'Break text or an image into tiles and scatter them with a brush. Press to widen the brush by half.',
    jsx: '<PixelDissolve text="arie" size={4} idle={0} />',
    note: 'Choose exactly one source. Images and inline SVG require alt. Use same-origin or CORS-enabled assets so the canvas can sample pixels.',
    preset: 'dissolve',
    props: {
      text: ['string', 'one source required', 'A single line to rasterize.'],
      src: ['string', 'instead of text', 'Image URL.'],
      svg: ['string', 'instead of text', 'Complete SVG markup.'],
      alt: alt('text or required for images'),
      width: ['number', '568', 'Logical canvas width.'],
      height: ['number', '426', 'Logical canvas height.'],
      font: ['string', 'bold 112px sans-serif', 'Canvas font shorthand.'],
      letterSpacing: ['number', '0', 'Tracking in logical pixels.'],
      color: ['string', '#242526', 'Text fill.'],
      background: [
        'string',
        'transparent',
        'CSS background beneath the artwork.',
      ],
      size: ['number', '3', 'Tile size in logical pixels.'],
      radius: ['number', '100', 'Brush reach in logical pixels.'],
      scatter: ['number', '78', 'Displacement scale in logical pixels.'],
      idle: ['number', '1', 'Edge scatter at rest, from 0 to 1.'],
      onError: [
        '(error: Error) => void',
        '—',
        'Handle image loading or canvas sampling failures.',
      ],
      ...style,
    },
  },
  SlideStack: {
    summary:
      'Slide five blocks between two stops in a wave. The connecting fill reacts to speed and pointer distance.',
    jsx: '<SlideStack stagger={-0.08} traverse={0.4} dwell={0.2} />',
    note: 'One cycle includes two moves and two pauses. Change the sign of stagger to reverse the row sequence.',
    preset: 'slide-stack',
    props: {
      stagger: [
        'number',
        '−0.083',
        'Offset per row as a fraction of a cycle, −0.5 to 0.5.',
      ],
      traverse: ['number', '0.306', 'Seconds per move, 0.05–10.'],
      dwell: ['number', '0.316', 'Seconds at each stop, 0–10.'],
      pull: [
        'number',
        '0.028',
        'Attraction from 0 to 0.06. Zero preserves color feedback.',
      ],
      ground: ['string', '#dedede', 'Stage color.'],
      block: ['string', '#191919', 'Block fill.'],
      accent: ['string', '#f0461e', 'Six-digit hex for the reactive fill.'],
      leftLabel: [
        'string',
        'LEFT',
        'Left caption. Pass an empty string to hide it.',
      ],
      rightLabel: [
        'string',
        'RIGHT',
        'Right caption. Pass an empty string to hide it.',
      ],
      paused,
      alt: alt('Five blocks sliding in a staggered wave'),
      ...style,
    },
  },
  SlitScan: {
    summary:
      'Rebuild a moving image from strips captured at different times. Move right or down to increase the delay.',
    jsx: '<SlitScan axis="vertical" history={1200} />',
    note: 'Supply a playable URL for muted, looping video cropped to 480 × 360. If playback fails the built-in sphere takes over.',
    preset: 'slit-scan',
    props: {
      src: ['string', 'striped sphere', 'Video URL.'],
      axis: [
        "'vertical' | 'horizontal'",
        "'vertical'",
        'Strip orientation. Horizontal strips respond to vertical motion.',
      ],
      slices: [
        'number',
        '96',
        'Strip count, capped at the scan dimension in pixels.',
      ],
      history: ['number', '1200', 'Maximum delay from 0 to 1500 ms.'],
      paused,
      onError: [
        '(error: Error) => void',
        '—',
        'Handle load or playback errors.',
      ],
      alt: alt('Slit-scan animation'),
      ...style,
    },
  },
  ThermalTrail: {
    summary: 'Paint a trail of heat across dots or the edges of a silhouette.',
    jsx: '<ThermalTrail radius={37} spread={24} />',
    note: 'Omit both sources for dots. For an image, use a black shape on transparency with same-origin or CORS access. Match the viewBox to your artwork.',
    preset: 'thermal',
    props: {
      path: ['string', '—', 'Filled SVG path data. Overrides src.'],
      src: ['string', '—', 'Transparent silhouette URL.'],
      viewBox: [viewBox[0], '[0, 0, 100, 100]', viewBox[2]],
      radius: ['number', '37', 'Trail width and reach.'],
      spread: ['number', '24', 'Pigment spread from dots or edges.'],
      stiffness: ['number', '380', 'Increase for quicker following.'],
      size: ['number', '7.2', 'Dot radius or relative path scale.'],
      alt: alt('interaction hint'),
      ...style,
    },
  },
  TileField: {
    summary:
      'Draw a line of type in small squares. Waves move through the grid and the pointer leaves a fading trail.',
    jsx: '<TileField text="Arie.js" columns={260} radius={140} />',
    note: 'Set speed to zero to keep just the brush. Set radius to zero to keep just the waves.',
    preset: 'tile-field',
    props: {
      text,
      columns: [
        'number',
        '320',
        'Grid columns from 48 to 480. Fewer columns give larger tiles.',
      ],
      speed: ['number', '1', 'Wave speed from 0 to 5.'],
      radius: ['number', '125', 'Brush radius in canvas units.'],
      fade: ['number', '0.8', 'Seconds to lose 95% intensity, 0.05–5.'],
      hue: ['number', '222', 'Accent hue in degrees.'],
      color: ['string', '#85878e', 'Resting tile color.'],
      fontFamily,
      fontWeight: ['number', '700', 'Font weight for the grid mask.'],
      alt: alt('text'),
      ...style,
    },
  },
  Arie: {
    summary: 'Render rounded pointer coordinates as a comma-separated pair.',
    jsx: '<Arie space="page" />',
    note: 'CoordinateSpace selects the viewport, document or screen as the origin.',
    props: {
      space: [
        "'client' | 'page' | 'screen'",
        "'client'",
        'Choose the coordinate system.',
      ],
    },
  },
  ArieCursorPosition: {
    summary: 'Display padded X and Y readings on separate lines.',
    jsx: '<ArieCursorPosition />',
    note: 'This renders two paragraphs. Place it inside a block container.',
    props: {},
  },
  AriePosition: {
    summary: 'Print the rounded viewport position as JSON.',
    jsx: '<AriePosition />',
    note: 'Use this for a quick readout. For numeric values in your own UI, select the pointer with useArieFrame.',
    props: {},
  },
  ArieDot: {
    summary:
      'Follow the pointer with a fixed dot that hides when the pointer leaves the window.',
    jsx: '<ArieDot size={12} color="#731fff" />',
    note: 'The dot ignores pointer events. Mount it outside transformed containers so it stays aligned to the viewport.',
    props: {
      size: ['number', '10', 'Diameter in pixels.'],
      color: ['string', 'currentColor', 'Dot background.'],
      ...style,
    },
  },
  ArieProvider: {
    summary: 'Give a React subtree its own motion bus.',
    jsx: '<ArieProvider>\n      <ArieDot />\n    </ArieProvider>',
    note: 'The provider is optional. For an isolated loop, pass a stable instance from createArieBus and destroy it when its owner unmounts.',
    props: {
      bus: ['ArieBus', 'getArieBus()', 'Bus read by descendant hooks.'],
      children: ['ReactNode', '—', 'Elements that share the selected bus.'],
    },
  },
} satisfies ComponentDocs;
