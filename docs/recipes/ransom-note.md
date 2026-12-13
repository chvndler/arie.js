# Ransom note

Open `/playground#ransom-note`. Hover or press to hold the current phrase. In **Adjust**, turn on Pause and change Seed to try different paper cuts without changing the words. Move Jitter toward zero to straighten the line. Hold controls the time between the start of a reveal and the next exit.

Copy the generated JSX and set [`phrases`](../api/react.md#ransomnote) to your own short lines. For a static treatment, pass a single phrase. The playground uses a 4 / 3 stage.

The component uses system font fallbacks. Assign font families to any of these CSS variables on the stage to use fonts already loaded by your app.

```css
.ransom-note {
  --visual-serif: Georgia, serif;
  --visual-display: Georgia, serif;
  --visual-grotesk: system-ui, sans-serif;
  --visual-sans: 'Inter Variable', sans-serif;
  --visual-wide: 'Archivo Black', sans-serif;
  --visual-mono: 'IBM Plex Mono', monospace;
  --visual-pixel: ui-monospace, monospace;
}
```
