# Figma extraction records

Write new records to `FIGMA_RECORDS_DIR/<fileKey>/<artifact>.json`, using the validated file key and the repository-relative records directory from [settings](settings.md). Create a record when the extraction starts and add verified IDs after each successful phase. A record's `destination.fileKey` must match the configured file before using its node IDs. Existing flat records with matching `destination.fileKey` are readable by Sync. A new file-scoped record takes precedence for the same basename.

| Field                               | Contents                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`, `component`, `updatedAt` | Schema version `1`, exact source component identity, ISO timestamp                                                                                |
| `source`                            | `path`, `exportName`, `commit`, `scope`, `dependencyPaths`, relevant `dirtyFiles`, optional `sha256`, verified deployment URL or ID if applicable |
| `destination`                       | `fileKey`, `fileUrl`, and page IDs actually used                                                                                                  |
| `nodes`                             | Native Figma IDs, roles, source mappings, and full source options where variants are simplified                                                   |
| `content`                           | Capture time and source kind, safe content revisions and flags when known, sanitized fixture provenance and limits                                |
| `views`                             | Route, state, viewport width and height, component bounds and container context, Figma frame ID, status, evidence, differences, and `checkedAt`   |

Keep source paths repository-relative. `source.sha256` accepts the main source hash or a map of relative paths to hashes. Evidence may use repository-relative paths or durable, non-sensitive URLs. Record unknowns and keep credentials, signed URLs, private data, and session IDs out of records.

Use `pending`, `verified`, `blocked`, or `not-checked` per view. Verification requires matching rendered comparisons and structural read-back. Track appearance, editability, organization, and source parity independently where useful. A local commit does not reproduce dirty source, dynamic content, or a fixture without its captured inputs. Preserve previous verification with its original provenance.

Follow `supersededForEditingBy` within the selected file's records to find current editing IDs. Keep predecessors and their dependencies as historical evidence. Report missing links, cycles, and unresolved current IDs before editing. Preserve records for other files and supporting evidence such as QA ledgers and design studies.
