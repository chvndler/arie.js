# Interactive canvas demos

Open **Adjust** to tune either effect. Copy the React example into a client-side TSX file and include the CSS from **Usage**. Both demos use the shared arie-js frame loop and apply input directly when reduced motion is enabled.

## Thermal trail

Use `<ThermalTrail />` from the local `arie-js` build. The [component API](../api/react.md#thermaltrail) includes a custom SVG path example. No additional stylesheet is required for rendering.

Open `/#thermal` and drag across the twelve dots. Choose **Adjust → Shape → Logo** to switch from the default ring to the Arie.js Press mark. Press to widen the trail. A chain of springs paints a low-resolution heat field. Both shapes sit above the heat. The ring reacts where the trail crosses each dot. In Logo mode the trail activates nearby points on the SVG outline, so moving across the solid mark spreads color around its edges. The glow fades as you move away from the mark. Leaving the stage restores the initial arc.

Trail width controls the painted area. Bloom controls how far the shape spreads pigment. Stiffness changes how quickly the trail follows input. Shape size changes the dot radius or scales the logo. The React example includes your settings and, in Logo mode, the path and viewBox. Reset restores the ring.

## Pixel dissolve

Open `/#dissolve` and brush through the wordmark. Press to expand the brush. Under **Adjust → Source**, choose Text, Image, SVG or Stripes. The code under **Usage** updates with your source, pixel size, brush radius and scatter.

The demo uses [PixelDissolve](../api/react.md#pixeldissolve) from the workspace build of `arie-js`. For the exact Text example, install `@fontsource/archivo-black` or remove its CSS import and choose a system font. The SVG example embeds the Press mark directly. For Image or Stripes, download the linked asset and place it at `public/static/img/og.jpg` or `public/stripes.svg` respectively, or replace `src` with your own URL.

Set `idle={0}` to keep artwork intact until the pointer enters. The renderer caches the grid and offsets so fragments can return to the same positions after each stroke.
