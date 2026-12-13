# Vector field

Open `/playground#field`. Move inside the field to steer it, then hold the pointer down to expand the radius by 50%. When the pointer leaves, the field returns to center. Reduced motion skips spring interpolation.

[VectorField](../../apps/website/src/presets/vector-field.tsx) tracks one element. A 2D spring follows normalized coordinates. Each grid point uses the same spring position, converted to local pixels.

```ts
const dx = point.x * width - x;
const dy = point.y * height - y;
const influence = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
const angle = Math.atan2(dy, dx) + (twist * influence * Math.PI) / 180;
```

The renderer groups the lines into three SVG paths by influence. Outer lines are moss green, those inside the radius turn olive, and the inner 60% use forest green. Spacing sets density and caps line length to avoid overlap. Below 500 px the field scales spacing to 72%. Stroke controls line thickness. Stiffness and damping tune the spring.

Under **Usage**, copy both React and CSS into your React project. Give the field a nonzero height so ARIE can measure it.
