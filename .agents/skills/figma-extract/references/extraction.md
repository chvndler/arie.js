# Native extraction procedure

## Capture the source

- Prefer a rendered call site or an existing gallery that exercises the exact props. Check the gallery against the source API before describing variant coverage. Capture actual component bounds and container context in addition to viewport width and height.
- Wait for fonts, images, hydration, and content to settle. Inspect computed values for unresolved tokens, typography, spacing, dimensions, media fit, and visibility. Use the source SVG and media assets. Record relevant content revisions, feature flags, and state or fixture inputs.
- For motion, record the trigger, timestamp or settled state, and reduced-motion behavior where relevant. Use a matching still or poster for video and canvas in native Design. Use sanitized fixtures to reach transactional or provider-backed states without changing real data.

## Build in the selected file

- Inspect the chosen page and existing role pages before adding nodes. Reuse source-matching compatible components, variables, and styles. Call `get_libraries` before design-system search and honor the selected libraries. Keep reusable mains separate from review instances. Preserve intentional edits, annotations, and unrelated nodes.
- Use editable native text, vectors, and layout. Restrict image fills to discrete source assets. Use the actual fonts and font axes. Report missing fonts as verification gaps. Preserve source semantics when mapping configurable props, visual variants, and responsive composition. Record full source options when the Figma inspector omits constant axes.
- Use auto layout and resizing modes that reflect the source. Recheck variant property keys and text/style bindings after regrouping or editing. When refreshing, snapshot instance overrides and original bindings before structural edits. Use the current Figma skill's response budgets and recovery process before retrying a potentially partial mutation. Remove only temporary nodes created for the current task.

## Check the result

- Compare browser and Figma views at matching widths, content, state, and crop. Check type, spacing, bounds, wrapping, responsive structure, media, and unintended clipping. Inspect short/long text, resizing, icon dimensions, and retained overrides on reusable instances where applicable.
- Read back real fills, styles, font bindings, instance/main links, and editable properties. Treat imported captures as evidence. Record a view as verified only after structural and visual checks pass. Record gaps clearly and keep the source and Figma IDs in the [artifact record](records.md).
