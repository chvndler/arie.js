# arie.js website

The home page (`/`) links to the playground, GitHub and the [documentation](../../docs/README.md#website-reference) at `/docs`. The playground (`/playground`) uses the workspace build of `arie-js`. Legacy links such as `/#spring` redirect to `/playground#spring`. Browse seventeen presets, including [Liquid ink](../../docs/recipes/canvas.md#liquid-ink), fluid type, slit scan and Chladni patterns. Each preset has live controls and **Copy as JSX / CSS vars** export. The bottom readout is a patchbay: press a value, then assign it to a parameter. See [Driving a control with a readout value](../../docs/recipes/README.md#driving-a-control-with-a-readout-value).

```sh
pnpm dev                          # from the repo root: library watch + site
pnpm build                        # library first, then Next.js
pnpm --filter arie-app start
```

`NEXT_PUBLIC_SITE_URL` (optional) sets the metadata base. It defaults to `https://arie.chxn.ch`. Each page sets its own canonical and sharing URL.

- Presets live in `src/presets/*.tsx`. See [docs/contributing.md](../../docs/contributing.md#adding-a-playground-preset).
- Follow the [Glaze UI guide](../../docs/contributing.md#website-design-system) for all three routes. Run `pnpm exec eslint -c glaze.eslint.config.mjs .` from the repository root. The website uses the existing UI SDK primitives and plain CSS.
