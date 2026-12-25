// Adapted from https://design.how/vault/badge-trail (MIT, Arlan Marat). See LICENSE.
// Bounded palettes reverse at the ends to keep the trail continuous.
const palettes = {
  spectrum: [0, 360],
  sunset: [320, 405],
  tide: [155, 260],
} as const;
const radii = { pill: '999px', rounded: '3px', square: '0px' } as const;

export type BadgeTrailTheme = keyof typeof palettes;
export type BadgeTrailVariant = keyof typeof radii;

export function badgeStyle(
  theme: BadgeTrailTheme,
  variant: BadgeTrailVariant,
  phase: number,
  intensity: number,
  outlined = false
) {
  const { from, to, saturation, lightness } = badgeColors(
    theme,
    phase,
    intensity
  );
  const accent = `hsl(${from} 68% 30%)`;
  return {
    borderRadius: radii[variant],
    background: outlined
      ? 'transparent'
      : `linear-gradient(115deg, hsl(${from} ${saturation}% ${lightness + 6}%), hsl(${to} ${saturation}% ${lightness}%))`,
    boxShadow: outlined
      ? 'inset 0 0 0 1px ' + accent
      : '0 1px 2px -1px rgba(20,20,30,0.35)',
    color: outlined ? accent : '#000',
  };
}

export function badgeColors(
  theme: BadgeTrailTheme,
  phase: number,
  intensity: number
) {
  const [start, end] = palettes[theme];
  function hue(t: number) {
    const progress = theme === 'spectrum' ? t : 1 - Math.abs(2 * (t % 1) - 1);
    return start + (end - start) * progress;
  }
  const saturation = 42 + 48 * intensity;
  const lightness = 84 - 14 * intensity;
  const from = hue(phase);
  const to = hue(phase + 1 / 12);
  return { from, to, saturation, lightness };
}

export function nextWordBag(
  words: readonly string[],
  random = Math.random
): () => string {
  let bag: number[] = [];
  let previous = -1;
  return () => {
    if (!bag.length) {
      bag = Array.from({ length: words.length }, (_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag[bag.length - 1] === previous) {
        const last = bag.length - 1;
        [bag[0], bag[last]] = [bag[last], bag[0]];
      }
    }
    previous = bag.pop()!;
    return words[previous];
  };
}
