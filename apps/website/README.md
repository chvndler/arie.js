# ARIE playground

A Next.js 16 app that dogfoods `arie-js`. It has an eye-tracking hero and a lab of presets (gaze field, scroll-scrubbed type, cursor trail, parallax stack, magnetic button). Each preset has live controls and **Copy as JSX / CSS vars** export. The hero readout can drive a control: arm `u`, `speed`, `scroll`, or another value, then press **Use** on a slider. The copied JSX includes the `mapRange` binding.

```sh
pnpm dev                          # from the repo root: library watch + site
pnpm --filter arie-app build
pnpm --filter arie-app start
```

`NEXT_PUBLIC_SITE_URL` (optional) sets the canonical URL for metadata. It defaults to `https://arie.chvndler.ch`.

- Presets live in `src/presets/*.tsx`. See [docs/contributing.md](../../docs/contributing.md#adding-a-playground-preset).
- Fonts (Lateral, Lateral Extended, Helvetica Rounded) load from `public/fonts` via `next/font/local`.
