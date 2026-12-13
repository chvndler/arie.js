# Spring response

The demo at `/playground#spring` combines the [Curl motion study](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=15-342) with the Press palette. Drag inside the preview, then release. With the stage focused, hold Space or Enter to stretch the shape. Reduced motion removes spring overshoot and limits the stretch.

[SpringResponse](../../apps/website/src/presets/spring-response.tsx) tracks a stationary button. The 2D spring follows the pointer relative to its center while pressed and returns to zero on release. A second spring grows a drop. A shared SVG blur and alpha threshold join the two silhouettes where they meet. Cursor trail uses the same filter for its moving dots.

In **Adjust**, stiffness controls the restoring force, damping controls how quickly the bounce settles, stretch scales the wave deformation, and drop size is a percentage of the stage width. **Reset** restores the defaults.

To reproduce the pointer effect, install `arie-js`, copy both **React** and **CSS** under **Usage**, and place [spring.svg](../../apps/website/public/spring.svg) in your public directory. The demo uses the SVG as an alpha mask. For another silhouette, supply a transparent SVG at the same URL. The example uses a flat surface and illustrates one instance. Give each filter a unique ID when rendering multiple copies.
