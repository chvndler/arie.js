# arie-js

## 2.0.0

### Major Changes

- 6939766: Rebuild ARIE around a single signal bus.

  **New**

  - One `requestAnimationFrame` pipeline and one lazily attached listener set for pointer (Pointer Events, with pressure), scroll, wheel and tracked elements: `createArieBus`, `getArieBus`, and the `arie-js/core` entry (framework-agnostic and SSR-safe).
  - Creative primitives: `mapRange`, `polar`, `damp`, `createSpring`/`createSpring2D`, `parallax`, `magnetic`, `scrub`, `viewProgress`, `stickyProgress`, `toTransform`, `toCssVars`/`setCssVars`.
  - React hooks: `useArieFrame`, `useArieEffect`, `useArieTarget(ref)`, `useArieMotion`, `useArieVars` (`--arie-*` CSS variables), `useArieSpring`, `ArieProvider`.

  **Breaking**

  - Package entry points fixed: `import` → ESM, `require` → CJS, types in `dist/types`. The UMD build has been removed.
  - React is now an external peer dependency (`^18.2.0 || ^19.0.0`) instead of being bundled.
  - Removed the `ScrollProps`, `EType` and `EventType` types.
  - `useArie` no longer throws for a missing element id or for unknown events, and `touchEnabled` is ignored.
  - `useArieScroll` now returns `"SCR: 0.420"` based on the real scroll height. The hard-coded `770` offset is gone.
  - `<Arie>` takes `space="client" | "page" | "screen"`. `<ArieDot>` is fixed-position with `size`/`color` props.
  - `useArie`, `useArieCursor`, `useArieDot`, `useAriePosition` and `useArieScroll` are deprecated wrappers over the bus.

  See `docs/migration.md`.

### Minor Changes

- Add BadgeTrail for seven gesture-based emotion vocabularies with custom word overrides, three gradient themes, three corner variants, spacing and optional idle playback.
- Add ElasticInk for spring-driven local distortion of text and SVG paths.
- Export ArieFluidType, SlitScan and Chladni with typed props for interactive lettering, time-sliced video and particle patterns. All three share the Arie motion loop and support reduced motion.
- Add Orbit, a draggable cursor sphere and a frosted word scene with customizable cursor labels, spin and inertia.
- Add RansomNote for seeded cut-paper lettering with custom phrases, staggered transitions and hover pause.
- Add SlideStack for staggered block motion with pointer attraction and customizable timing, colors and labels.
- Blend the ThermalTrail core with nearby SVG artwork and support transparent silhouette files through the new src prop.
- 57ffb04: Add ThermalTrail and PixelDissolve React components and their TypeScript props. ThermalTrail follows a ring of dots or a custom SVG path. PixelDissolve scatters text, images and inline SVG artwork. Both use the shared motion loop and respect reduced motion.
- Add TileField for tiled text with drifting waves and a fading pointer trail.
