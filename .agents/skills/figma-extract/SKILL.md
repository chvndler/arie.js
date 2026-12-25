---
name: figma-extract
description: Extract a named component, section, page, or design-system element from running code into editable Figma Design layers. Requires FIGMA_PROJECT_URL. Use for code-to-Figma references, reusable native components, and visual parity checks against rendered source.
---

# Figma Extract

1. **Resolve settings first.** Run `python3 -B <figma-extract>/scripts/figma_settings.py` from the target code checkout, passing task settings as `KEY=value` arguments. Follow the [settings reference](references/settings.md). Pass an explicit target URL from the task as `FIGMA_PROJECT_URL`. If the setting is missing or invalid, ask for the Figma Design file or node URL before accessing the canvas. Verify access with the current connection. Use the resolved file for every canvas call and artifact record. For a Sync refresh, reuse that run's validated settings.
2. **Trace the exact source.** Find the export and call site. Inspect props, defaults, supported variants, styling, assets, tokens, content ownership, and responsive rules. Prefer the actual route or a gallery that renders the real component with the requested context. Use a local fixture with sanitized data if needed. Preserve the named source across capture, Figma naming, and records.
3. **Confirm scope and prepare the capture.** Resolve the source ref, route, viewports, states, and destination page. Prefer the requested viewports or source breakpoints and fall back to 1440 and 390 CSS pixels. Announce the resolved source and Figma target before writing. Default to the rendered state and reusable native parts where applicable. Expand variants only when requested and record the coverage.
4. **Build and verify.** Follow the [native extraction procedure](references/extraction.md). Load the current `figma-use` skill before any `use_figma` call. Load `figma-generate-design` for visible mutations and `figma-generate-library` for reusable library assets. Follow their current session, tool, and retry contracts. Preserve existing work and ask before destructive replacement or intentional design conflicts.
5. **Record and hand off.** Compare browser and Figma renders at matching content, state, and dimensions, then read back native editability. Follow the [artifact record contract](references/records.md) and record each viewport separately. Return node links, source, verified views, evidence gaps, and the record path.

Use [Figma Sync](../figma-sync/SKILL.md) for drift reviews or scoped refreshes. Runnable code layers, publishing, and Code Connect are separate deliverables.
