---
name: figma-sync
description: Check or refresh an existing code-to-Figma extraction against current code, content, and rendered evidence. Requires FIGMA_PROJECT_URL. Use for read-only drift reviews and explicitly requested updates to recorded Figma artifacts.
---

# Figma Sync

1. **Resolve settings first.** Run `python3 -B <figma-sync>/scripts/check-records.py` from the target code checkout with the [shared settings](../figma-extract/references/settings.md). Pass an explicit target URL from the task as `FIGMA_PROJECT_URL`. Ask for the Figma Design file or node URL if the setting is missing or invalid. Keep all reads and edits on the resolved file. Use a verified deployment ref for a deployed comparison.
2. **Inventory the comparison.** Choose the artifact from the task, `ARTIFACTS`, or the verified node selector. The preflight returns the resolved settings, recorded Git inputs, hashes, legacy records, and supersession. It is read-only. Use the [record contract](../figma-extract/references/records.md) to trace current editing IDs and preserve predecessor evidence. A missing record means the baseline is unverified.
3. **Check for drift.** Compare the same source ref and scope throughout. Follow imports, call sites, shared styles, tokens, fonts, assets, motion and content beyond recorded dependencies. Load `figma-use` before `use_figma` and verify the current connection. Read the recorded nodes in the configured file, including their current page. Use matching browser and Figma renders to distinguish confirmed differences from candidate source changes, intentional or manual edits, and evidence gaps. Keep check mode read-only for Figma and local records.
4. **Refresh only on explicit request.** A user-requested refresh, including a per-run `SYNC_MODE=refresh`, allows scoped edits. A saved setting alone leaves the run read-only. Follow [Figma Extract](../figma-extract/SKILL.md) for construction and acceptance. Update compatible nodes in place and preserve overrides, annotations, and manual decisions. Ask before destructive replacement or overwriting intentional changes. Verify each affected view before refreshing its record and retain previous evidence with its original source.

Return the compared source and Figma links, candidate changes, confirmed differences or refreshed views, and remaining evidence gaps. Publishing, recurring checks, and Code Connect are separate work.
