#!/usr/bin/env python3
"""Resolve Figma skill settings for the target Git checkout."""

import argparse
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlsplit, urlunsplit


KEYS = {
    "FIGMA_PROJECT_URL", "FIGMA_PAGE", "FIGMA_NODE_ID", "FIGMA_RECORDS_DIR",
    "SOURCE", "SOURCE_ROUTE", "SOURCE_SCOPE", "SOURCE_REF", "VIEWPORTS",
    "VARIANTS", "SYNC_MODE", "ARTIFACTS",
}
DESIGN_PATH = re.compile(r"/(?:design|file)/([A-Za-z0-9_-]+)(?:/branch/([A-Za-z0-9_-]+))?(?:/[^/]+)?/?")
NODE_ID = re.compile(r"I?\d+[-:]\d+(?:;I?\d+[-:]\d+)*")


def assignment(text):
    key, separator, value = text.partition("=")
    key = key.strip()
    if not separator or key not in KEYS:
        raise ValueError(f"Unknown setting or missing '=' for {key!r}")
    value = value.strip()
    if value.startswith(("'", '"')):
        if len(value) < 2 or value[-1] != value[0]:
            raise ValueError(f"Unclosed quote for {key}")
        value = value[1:-1]
    return key, value


def read_assignments(lines, label):
    values = {}
    for number, line in enumerate(lines, start=1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        try:
            key, value = assignment(line)
            if key in values:
                raise ValueError(f"Duplicate setting {key}")
        except ValueError as error:
            raise ValueError(f"{label}, entry {number}: {error}") from error
        values[key] = value
    return values


def design_url(value):
    if not value or not value.strip():
        raise ValueError("FIGMA_PROJECT_URL is required. Set it to the target Figma Design file or node URL.")
    url = urlsplit(value.strip())
    path = DESIGN_PATH.fullmatch(url.path)
    if url.scheme != "https" or url.netloc.lower() not in {"figma.com", "www.figma.com"} or not path:
        raise ValueError("FIGMA_PROJECT_URL must be an HTTPS Figma Design file or node URL.")

    query = parse_qs(url.query, keep_blank_values=True)
    if "version-id" in query:
        raise ValueError("FIGMA_PROJECT_URL must point to the current Figma file, without a version-id.")
    nodes = query.get("node-id", [])
    if len(nodes) > 1:
        raise ValueError("FIGMA_PROJECT_URL contains multiple node IDs.")
    node = normalize_node(nodes[0], "node-id in FIGMA_PROJECT_URL") if nodes else None
    file_key, branch_key = path.groups()
    project_url = urlunsplit(("https", "www.figma.com", url.path, "", ""))
    return project_url, branch_key or file_key, node


def normalize_node(value, key):
    if not NODE_ID.fullmatch(value):
        raise ValueError(f"{key} must be a Figma node ID such as 12:34 or 12-34.")
    return value.replace("-", ":")


def option(values, key, default, choices):
    value = values.get(key) or default
    if value not in choices:
        raise ValueError(f"{key} must be one of {', '.join(choices)}.")
    return value


def repo_root(path):
    result = subprocess.run(
        ["git", "-C", str(path), "rev-parse", "--show-toplevel"],
        capture_output=True, text=True,
    )
    if result.returncode:
        raise ValueError("Run this from the target Git checkout or pass --repo with its path.")
    return Path(result.stdout.strip())


def resolve_settings(repo, overrides):
    root = repo_root(repo)
    config = root / ".figma.env"
    try:
        file_settings = read_assignments(config.read_text(encoding="utf-8").splitlines(), config.name)
    except FileNotFoundError:
        file_settings = {}

    environment_settings = {key: os.environ[key] for key in KEYS if key in os.environ}
    task_settings = read_assignments(overrides, "Command line")
    values = {}
    for layer in (file_settings, environment_settings, task_settings):
        if "FIGMA_PROJECT_URL" in layer and values.get("FIGMA_PROJECT_URL") != layer["FIGMA_PROJECT_URL"]:
            for key in ("FIGMA_PAGE", "FIGMA_NODE_ID"):
                values.pop(key, None)
        values.update(layer)

    url, file_key, linked_node = design_url(values.get("FIGMA_PROJECT_URL"))
    explicit_node = values.get("FIGMA_NODE_ID")
    if explicit_node:
        explicit_node = normalize_node(explicit_node, "FIGMA_NODE_ID")
        if linked_node and explicit_node != linked_node:
            raise ValueError("FIGMA_NODE_ID and the Figma URL point to different nodes.")

    records_dir = Path(values.get("FIGMA_RECORDS_DIR") or ".agents/figma/artifacts")
    if records_dir == Path(".") or records_dir.is_absolute() or ".." in records_dir.parts:
        raise ValueError("FIGMA_RECORDS_DIR must be a directory relative to the target repository.")
    if not (root / records_dir / file_key).resolve().is_relative_to(root.resolve()):
        raise ValueError("The selected record directory must resolve inside the target repository.")

    viewports = []
    if values.get("VIEWPORTS"):
        widths = [item.strip() for item in values["VIEWPORTS"].split(",")]
        if any(not re.fullmatch(r"[1-9][0-9]*", width) for width in widths):
            raise ValueError("VIEWPORTS must be comma-separated positive widths, such as 1440,390.")
        viewports = list(dict.fromkeys(map(int, widths)))

    artifacts = []
    if values.get("ARTIFACTS"):
        artifacts = [item.strip() for item in values["ARTIFACTS"].split(",")]
        if any(not re.fullmatch(r"[^/\\\s]+\.json", name) for name in artifacts):
            raise ValueError("ARTIFACTS must contain exact JSON basenames, separated by commas.")
        artifacts = list(dict.fromkeys(artifacts))

    source_scope = option(values, "SOURCE_SCOPE", "local", ("local", "committed", "deployed"))
    return {
        "repository": str(root),
        "projectUrl": url,
        "fileKey": file_key,
        "page": values.get("FIGMA_PAGE") or None,
        "nodeId": explicit_node or linked_node,
        "recordsDir": records_dir.as_posix(),
        "source": values.get("SOURCE") or None,
        "sourceRoute": values.get("SOURCE_ROUTE") or None,
        "sourceScope": source_scope,
        "sourceRef": values.get("SOURCE_REF") or (None if source_scope == "deployed" else "HEAD"),
        "viewports": viewports,
        "variants": option(values, "VARIANTS", "default", ("default", "all")),
        "syncMode": option(values, "SYNC_MODE", "check", ("check", "refresh")),
        "artifacts": artifacts,
    }


def settings_parser(description):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--repo", type=Path, default=Path.cwd(), help="Target Git checkout (defaults to the working directory)")
    parser.add_argument("overrides", nargs="*", metavar="KEY=value", help="Per-run settings overrides")
    return parser


def main():
    parser = settings_parser(__doc__)
    args = parser.parse_args()
    try:
        settings = resolve_settings(args.repo, args.overrides)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps(settings, indent=2))


if __name__ == "__main__":
    main()
