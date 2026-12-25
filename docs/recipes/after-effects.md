# After Effects trail export

Use the playground to perform a gesture once, preview it with different trail settings and bring editable animation into After Effects. No plug-in or account is required.

Liquid is a browser compositing effect for the live preview, recorded playback and React export. The After Effects scripts and expressions do not include its SVG filter. Turn Liquid off to preview the unfiltered shapes.

## Choose an export

Open `/playground#trail` or `/playground#badge-trail`. The After Effects control sits under the stage. **Adjust** sets the starting values for an export.

| Mode         | Use it for                                                    | Motion source                                           |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------- |
| Editable rig | Apply live controls to existing artwork                       | Figure eight or trimmed gesture, editable on a new null |
| Expressions  | Paste individual behaviors onto properties                    | Your own animated 2D null named `Arie Path`             |
| Keyframes    | Recreate the recording with generated dots or text and shapes | Recorded gesture or sample                              |

## Apply an editable rig

1. Choose **Editable rig** and **Download rig .jsx**. Without a take, the script includes the three-second figure eight. To replace it, record and trim a gesture first.
2. In After Effects, open a comp and put the playhead at the desired start. Select one or more unlocked, unparented 2D artwork layers with combined Position dimensions. Use centered anchors if the art should sit on the path. Precompose grouped designs, including text with its background, to move them as a unit.
3. Choose **File → Scripts → Run Script File**. One selected layer becomes the first follower and is duplicated up to **Dots** or **Badge limit** total layers. Copies have audio muted. A multiple selection uses each layer once in timeline order, top first.
4. Select the new **Arie Cursor Trail** or **Arie Badge Trail** null. Press **P** to reshape or retime its Position path. In **Effect Controls**, adjust the sliders during preview. To use your own motion, replace the null’s Position keys. Keep the null unparented and in 2D.

**Influence** blends the followers from the original properties at 0 to the full effect at 100. Existing Position keys contribute their movement relative to the value at installation. **Artwork Size** scales each item as a percentage. **Arie Order** on each follower sets its one-based slot independently of timeline order. **Arie Driver** links to the null. If you duplicate followers yourself, assign new order values and update **Layers** on the null to match the total. The slider controls timing and taper, it does not create or delete layers.

- **Cursor Trail** controls delay per layer in milliseconds, stiffness, damping, taper, velocity stretch and orientation. Orient starts at 0 to keep type upright. Set it to 100 to follow the path tangent. Each follower samples the last 0.6 seconds of the delayed driver directly. This keeps the cost independent of earlier followers and approximates the live spring chain.
- **Badge Trail** places your artwork at successive points on the path. Adjust Interval, Lifetime and Fade in milliseconds, Pop in percent, Exit Rotation in degrees and Rise in comp pixels. Each layer repeats after one cycle of drops. Lifetime is capped by the cycle length. Drops stop at the last path key. Try a 125 ms interval and 75% Artwork Size for wider labels. Existing artwork keeps its own colors and text. Use Keyframes for gesture words, telemetry, scramble and collision avoidance.

The script checks all selected layers before applying changes. It rejects track mattes, adjustments, nulls, existing Arie controls and expressions on affected transforms. It preserves layer timing and comp duration. Leave room for the motion and its tail. Influence at zero leaves generated duplicates in place. Use **Undo** immediately after installation to revert the entire operation.

## Copy individual expressions

Create an unparented 2D null named exactly `Arie Path` and animate its Position. Place your unparented 2D artwork immediately below the null. In **Expressions**, choose a property and copy the code. Option-click (Mac) or Alt-click (Windows) the matching stopwatch and paste. Repeat per property and follower. Avoid replacing an expression you want to keep.

Position supplies the path, Scale adds stretch or pop, and Rotation orients or twists the artwork. Badge Trail also needs Opacity for the timed appearance and fade. The snippets use timeline order and numeric constants. Set `count` to your number of followers for taper and badge recycling. Edit constants consistently across properties or choose the rig for shared sliders. Copying does not include recorded motion.

## Record and edit

1. Open `/playground#trail` or `/playground#badge-trail`. Choose **Try sample** for a figure eight, or **Record** to arm the stage.
2. Move into the stage or draw with a finger or pen. Release, leave the stage or wait six seconds to finish. Escape cancels. A short tail lets dots settle or badges fade.
3. Pause, scrub **Playback**, and choose **Set in** or **Set out**. **Reset trim** restores the full range. Loop affects preview only. Reduced motion starts the preview paused.
4. Open **Adjust** to change the trail. The link below the controls reuses the gesture on the other trail. Each trail has its own appearance settings. Trim and frame rate reset when switching presets.
5. For **Keyframes**, choose 24, 30 or 60 fps and **Download .jsx**. A range with no visible artwork needs a longer trim.

One take lives in page memory. Clear, a new completed recording or a reload removes it. Recording stores pointer positions relative to the stage, timestamps and press state locally. Outlined coordinate badges use stage pixels. React and CSS snippets still describe the live interaction.

## Import a keyframed composition

Choose **File → Scripts → Run Script File** and open the downloaded file. This is an ExtendScript file, separate from the React example. The script opens a transparent 1920 × 1080 composition fitted around the 4:3 stage. With an active composition and time remaining, it also inserts the new composition as one layer at the playhead. It leaves the parent duration unchanged. Undo once to remove the import.

- **Arie Controls** moves, rotates or scales the entire trail. Its **Artwork Size** slider changes artwork size without moving the path.
- **Cursor Trail** uses one shape layer per dot. Edit the Position keys, color or ellipse. The leading dot has velocity stretch and rotation.
- **Badge Trail** pairs each shape with an editable text layer. Source Text briefly scrambles before revealing the label. Edit the underlying text and resize the rectangle for longer copy. Paper Mono Regular is used when installed locally as a desktop font, otherwise After Effects uses its default font. Each drop adds two layers, so longer takes with short intervals can be heavy.

## Keyframe fidelity

Arie records the gesture, then runs the springs or seeded badge engine at 60 steps per second. The initial live interaction can differ from replay. The recording preview shows the simplified export artwork with solid colors, separate dots and no browser blur, shadows or stage background. The script samples transforms at the selected frame rate. Lower rates can skip brief changes. Physics settings are baked into editable keyframes. Change stiffness, damping or badge timing in Arie and export again to recalculate them.

To test the generator after building the library, run `node --test apps/website/test/*.test.mjs` with Node 22.18 or newer. These tests use a simulated host. For native verification, import both samples into a test project, inspect the control null and text, scrub the entrance and fade, and check for expression errors.
