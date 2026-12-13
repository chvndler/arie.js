# Badge trail

Open `/playground#badge-trail`. Move slowly to leave pale labels and flick across the stage for brighter colors. Each gesture shuffles its own set of words. The labels describe the motion playfully and do not infer a person’s emotional state.

Enable **Adjust → Effects → Liquid** to connect nearby badges in the live stage, replay and React export. Use Goo to include the idle trail everywhere. The [wrapper example](../api/react.md#liquid) keeps the badge background transparent.

| Gesture              | Badges                               |
| -------------------- | ------------------------------------ |
| Slow movement        | CALM · CURIOUS · PATIENT             |
| Fast movement        | RESTLESS · ELECTRIC · FEARLESS       |
| Sudden stop          | HESITANT · STILL · UNSURE            |
| Direction change     | IMPULSIVE · INDECISIVE · SPONTANEOUS |
| Circular movement    | DREAMING · THINKING · LOST           |
| Rapid back and forth | ANXIOUS · CHAOTIC · FRANTIC          |
| Click and drag       | DETERMINED · FOCUSED · STUBBORN      |

Try a sharp corner, then reverse twice quickly to switch from a turn to a shake. Draw a continuous loop in either direction for circular words. A held drag takes priority. Flick and hold still for a final stop badge. Badges fade out after 830 ms. Leave the stage to let the idle path take over.

Open **Adjust** and choose **Spectrum**, **Sunset** or **Tide** under **Theme**. Use **Shape** to try **Pill**, **Rounded** or **Square**. Pause the trail to compare combinations on the same badges. **Copy** in the React tab includes both selections.

Keep moving to see an outlined reading about every seven badges. Readings cycle through speed (`842 PX/S`), direction (`−32°`), viewport coordinates (`X: 284`, `Y: 192`) and distance (`Δ 14PX`). Speed uses Arie’s smoothed pointer speed. Direction and distance compare the pointer positions at consecutive badge drops. Right is 0° and clockwise is positive. All distances use CSS pixels.

Turn off **Motion data** for words only. The generated JSX includes your choice. When using custom words directly, opt in with `<BadgeTrail words={['ONE', 'TWO']} telemetry />`.

Increase Interval to slow the drops or Distance to spread them out. Badge limit caps the number on screen. Turn off Idle trail for a pointer-only effect, or use Pause to inspect a frame. Copy the generated JSX and set [`words`](../api/react.md#badgetrail) to use your own labels.

The component updates spans directly on Arie’s frame loop. It suspends offscreen and in hidden tabs. Vertical touch gestures can scroll the page.

Use [After Effects trail export](./after-effects.md) to record a gesture and generate editable text and shape layers.
