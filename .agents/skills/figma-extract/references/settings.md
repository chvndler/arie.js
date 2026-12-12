# Figma skill settings

Both skills use `FIGMA_PROJECT_URL` as the required destination. Set it to a Figma **Design file or node URL**. A node link also selects the node. The URL is validated before any Figma access. The resolver derives the file key and stops on missing or invalid values. Verify current account access in the connector before using the result. [Figma file and node URL reference](https://developers.figma.com/docs/rest-api/file-endpoints/)

Put durable settings in `.figma.env` at the root of the **code repository being worked on**. Use one `KEY=value` per line. Blank lines, full-line `#` comments, and quoted values are supported. The resolver reads values as data. The precedence is per-run `KEY=value` arguments, then exported environment variables, then `.figma.env`. A higher-priority change to the project URL clears inherited page and node selectors. Pass new selectors alongside the new URL when needed. An empty `FIGMA_PROJECT_URL` fails instead of falling back to a lower-priority value. The previous `settings.json` and artifact records contain historical destinations. Copy a verified Design URL into the new setting to use it.

| Key                 | Purpose                                                  | Default                                                                                  |
| ------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `FIGMA_PROJECT_URL` | HTTPS Design file or node link                           | Required                                                                                 |
| `FIGMA_PAGE`        | Exact Figma page name or ID                              | Resolve from the node, record, or file structure                                         |
| `FIGMA_NODE_ID`     | Exact node ID, such as `12:34`                           | Node in the URL when present                                                             |
| `FIGMA_RECORDS_DIR` | Repository-relative base folder for extraction records   | `.agents/figma/artifacts`                                                                |
| `SOURCE`            | Named code export, file path, or scope                   | Task request                                                                             |
| `SOURCE_ROUTE`      | Rendered app route or preview URL                        | Resolve from the call site                                                               |
| `SOURCE_SCOPE`      | `local`, `committed`, or `deployed`                      | `local`                                                                                  |
| `SOURCE_REF`        | Git ref used for comparison                              | `HEAD` for local or committed. Resolve and verify the deployed commit for deployed work. |
| `VIEWPORTS`         | Comma-separated widths in CSS pixels, such as `1440,390` | Source breakpoints, then `1440,390`                                                      |
| `VARIANTS`          | Extract `default` or `all` supported visual variants     | `default`                                                                                |
| `SYNC_MODE`         | Sync `check` or `refresh`                                | `check`                                                                                  |
| `ARTIFACTS`         | Comma-separated JSON basenames for Sync                  | Scoped to the task, or all records in the file for an inventory                          |

If both the URL and `FIGMA_NODE_ID` specify a node, they must agree. Resolve a selected node's current page before using `FIGMA_PAGE`. For Extract, a selected node can identify a context or parent. A link alone does not authorize replacing the linked node. For Sync, only a refresh explicitly requested for this run authorizes edits. A saved `SYNC_MODE=refresh` setting alone does not authorize canvas writes.

From the target code checkout, run the [resolver](../scripts/figma_settings.py) with Python 3.9 or newer. Replace the example skill path with its absolute location. If the agent runs from another directory, pass `--repo` with the target checkout. Pass task values as individual, quoted arguments when needed. An explicit target URL in the task becomes the per-run `FIGMA_PROJECT_URL`.

```sh
python3 -B /path/to/local.skills/skills/figma-extract/scripts/figma_settings.py \
  'FIGMA_PROJECT_URL=https://www.figma.com/design/ExampleFileKey/My-Project' \
  'SOURCE=AccountSettings' 'SOURCE_ROUTE=/settings' 'VIEWPORTS=1440,390'
```
