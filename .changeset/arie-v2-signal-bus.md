---
'arie-js': major
---

Rebuild ARIE around a single signal bus.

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
