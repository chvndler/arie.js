# Interactive canvas demos

Open **Adjust** to tune each effect. Copy the React example into a client-side TSX file and include the CSS from **Usage**. All six demos share the arie-js frame loop. Thermal trail and Pixel dissolve apply input directly with reduced motion. The other four show static artwork.

## Thermal trail

Use `<ThermalTrail />` from the local `arie-js` build. The [component API](../api/react.md#thermaltrail) includes a custom SVG path example. No additional stylesheet is required for rendering.

Open `/playground#thermal` and drag across the twelve dots. In **Adjust → Shape**, choose **Logo** for the Arie.js Press mark or **Kit K** for the [Figma asset](https://www.figma.com/design/9TiyybStosDoPzNkTWpHp7/kit?node-id=3469-852). Approach the outline slowly to see the black trail merge with it, then move away to separate them. Press to widen the trail. Leaving the stage restores the original silhouette and resting glow.

For Kit K, download `kit-k-black.svg` below **Usage** and place it in your app’s public directory. The exported JSX uses the file’s original viewBox. Logo includes its path directly.

Trail width controls the painted area. Bloom controls how far the shape spreads pigment. Stiffness changes how quickly the trail follows input. Shape size changes the dot radius or scales the logo. The React example includes your settings and, in Logo mode, the path and viewBox. Reset restores the ring.

## Pixel dissolve

Open `/playground#dissolve` and brush through the wordmark. Press to expand the brush. Under **Adjust → Source**, choose Text, Image, SVG or Stripes. The code under **Usage** updates with your source, pixel size, brush radius and scatter.

The demo uses [PixelDissolve](../api/react.md#pixeldissolve) from the workspace build of `arie-js`. For the exact Text example, install `@fontsource/archivo-black` or remove its CSS import and choose a system font. The SVG example embeds the Press mark directly. For Image or Stripes, download the linked asset and place it at `public/static/img/og.jpg` or `public/stripes.svg` respectively, or replace `src` with your own URL.

Set `idle={0}` to keep artwork intact until the pointer enters. The renderer caches the grid and offsets so fragments can return to the same positions after each stroke.

## Fluid type

Open `/playground#fluid-type` and trace the outside of the R. Press to pull ink across its counter. Increase Reach to affect neighboring letters and Viscosity to slow the response. Replace the [ArieFluidType](../api/react.md#ariefluidtype) text in the copied JSX with your own word.

## Slit scan

Open `/playground#slit-scan` and move left to right. Switch to Horizontal and move vertically. Set History to zero to compare the original sphere with the delayed strips. Pause holds the composition. To sample real frames, add `src="/motion.webm"` to [SlitScan](../api/react.md#slitscan) and put your clip in the public folder.

## Chladni

Open `/playground#chladni` and move diagonally to shift both modes. Try 2 and 9 for a finer pattern, then leave the stage to let the grains settle. Use Grains to balance density and rendering cost. The copied [Chladni](../api/react.md#chladni) example includes both modes as a frequency pair.

## Elastic ink

Open `/playground#elastic-ink` and move across the opening in the “a”. Press to enlarge it, then leave the stage to restore the original. Use **Adjust → Source → Logo** to switch to the Arie mark. Increase Radius to reach nearby strokes or lower Stiffness for more lag.

The [ElasticInk](../api/react.md#elasticink) text snippet uses `@fontsource/archivo-black`. Install it or omit the font import and prop to use the default. The logo snippet includes the path and viewBox. Replace both with your own SVG values and update the accessible label.

## Liquid ink

Open `/playground#liquid-ink` and glide across the gap between the “r” and “i”. Press to join the strokes, then move away to separate them. Switch **Adjust → Source** to **Logo** to try a filled SVG. Radius controls the affected area, Gooeyness controls how much joins and Softness controls the edge. Lower Damping for a springier return.

Copy the [LiquidInk](../api/react.md#liquidink) React and CSS examples from Usage. The text example uses the same optional Archivo Black font as Elastic ink. The effect runs in the browser and does not require an After Effects extension.

## Orbit

Open `/playground#orbit`. Move through the labels to push them apart. Drag sideways to spin the sphere and release to throw it. Vertical touch gestures still scroll the page. Under **Adjust**, switch **Scene** from **Sphere** to **Cursors** to scatter three labels around a frosted word. Edit `word` in the exported JSX to change the lettering. In either scene, raise Friction to shorten the throw or toggle Pause to hold a frame. Copy the generated JSX and pass your own [cursor names and colors](../api/react.md#orbit).

## Slide stack

Open `/playground#slide-stack`. Move over a row to pull it toward the pointer and warm the color beneath it. Under **Adjust**, set Stagger to zero to synchronize the rows, then switch its sign to reverse the wave. Increase Dwell to hold the stops longer. Pause freezes the current frame. The generated [SlideStack](../api/react.md#slidestack) example converts Travel and Dwell from milliseconds to seconds.

## Tile field

Open [Tile field](/playground#tile-field) and sweep across the word. Set Wave speed to zero to isolate the brush, then increase Fade for a longer trail. Reduce Columns for more distinct squares on small screens. Copy the JSX and replace `text` with a short name. See [TileField](../api/react.md#tilefield) for sizing, color and motion settings.
