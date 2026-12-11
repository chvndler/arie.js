/** Server-safe preset list for navigation; keep ids/titles in sync with each preset. */
export const presetNav = [
  { id: 'gaze', title: 'Gaze field' },
  { id: 'scrub', title: 'Scroll-scrubbed type' },
  { id: 'trail', title: 'Cursor trail' },
  { id: 'parallax', title: 'Parallax stack' },
  { id: 'magnetic', title: 'Magnetic button' },
] as const;
