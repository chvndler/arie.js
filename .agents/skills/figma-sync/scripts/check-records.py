#!/usr/bin/env python3
"""Read-only source preflight. It never changes Figma or verification records."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'figma-extract' / 'scripts'))
from figma_settings import resolve_settings, settings_parser


def run_git(root, *args):
    return subprocess.run(['git', '--literal-pathspecs', '-C', str(root), *args], capture_output=True)


def resolve_commit(root, ref):
    if not isinstance(ref, str) or not ref:
        return None
    result = run_git(root, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}')
    return None if result.returncode else result.stdout.decode().strip()


def read_records(directory, file_key, errors):
    records, supporting, legacy = {}, [], []
    for folder, scoped in ((directory / file_key, True), (directory, False)):
        for path in sorted(folder.glob('*.json')):
            try:
                record = json.loads(path.read_text(encoding='utf-8'))
                if not isinstance(record, dict):
                    raise ValueError('Expected a JSON object')
            except (ValueError, OSError) as error:
                if scoped:
                    errors.append({'artifact': path.name, 'issue': str(error)})
                continue

            if not isinstance(record.get('source'), dict) or not record.get('component'):
                if scoped:
                    supporting.append(path.name)
                continue

            destination = record.get('destination')
            if not isinstance(destination, dict) or destination.get('fileKey') != file_key:
                if scoped:
                    errors.append({'artifact': path.name, 'issue': 'Destination file key must match its record folder'})
                continue

            if path.name not in records:
                records[path.name] = record
                if not scoped:
                    legacy.append(path.name)
    return records, supporting, legacy


def main():
    parser = settings_parser(__doc__)
    args = parser.parse_args()
    try:
        settings = resolve_settings(args.repo, args.overrides)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    root = Path(settings['repository'])
    file_key = settings['fileKey']
    scope = settings['sourceScope']
    ref_name = settings['sourceRef']
    if ref_name is None:
        parser.error('Set SOURCE_REF to the independently verified deployed commit before running the preflight.')
    commit = resolve_commit(root, ref_name)
    if not commit:
        parser.error('SOURCE_REF is not an available commit')
    errors = []
    records, supporting, legacy = read_records(root / settings['recordsDir'], file_key, errors)
    resolved = {}
    for name in records:
        chain, target = [], name
        while target not in chain:
            chain.append(target)
            next_name = records[target].get('supersededForEditingBy')
            if not next_name:
                resolved[name] = target
                break
            if not isinstance(next_name, str) or next_name not in records:
                errors.append({'artifact': name, 'issue': 'Missing/noncanonical supersession target', 'target': next_name})
                break
            target = next_name
        else:
            errors.append({'artifact': name, 'issue': 'Supersession cycle', 'chain': chain})
    selected = settings['artifacts'] or list(records)
    for name in selected:
        if name not in records:
            errors.append({'artifact': name, 'issue': 'Requested artifact is not a canonical source record'})
    results = []
    for name in selected:
        if name not in records:
            continue
        source = records[name]['source']
        # Editing repairs may omit dependencies that remain relevant in predecessors.
        related = [name] + [other for other in records if other != name and resolved.get(other) == name]
        paths = set()
        for related_name in related:
            item = records[related_name]['source']
            dependency_paths = item.get('dependencyPaths') or []
            dirty_files = item.get('dirtyFiles') or []
            if not isinstance(dependency_paths, list) or not isinstance(dirty_files, list):
                errors.append({'artifact': related_name, 'issue': 'dependencyPaths and dirtyFiles must be lists'})
                continue
            inputs = [item.get('path'), *dependency_paths, *dirty_files]
            if any(path is not None and not isinstance(path, str) for path in inputs):
                errors.append({'artifact': related_name, 'issue': 'Source paths must be strings'})
                continue
            paths.update(path for path in inputs if path)
        unsafe = [path for path in paths if Path(path).is_absolute() or '..' in Path(path).parts]
        if unsafe:
            errors.append({'artifact': name, 'issue': 'Source paths must be repository-relative', 'paths': sorted(unsafe)})
            continue
        paths = sorted(paths)
        baseline_id = resolve_commit(root, source.get('commit'))
        changed, dirty, missing, untracked = [], [], [], []
        if paths:
            if baseline_id:
                diff = run_git(root, 'diff', '--name-only', baseline_id, commit, '--', *paths)
                if diff.returncode:
                    errors.append({'artifact': name, 'issue': 'Git source comparison failed'})
                else:
                    changed = diff.stdout.decode().splitlines()
            if scope == 'local':
                dirty = run_git(root, 'diff', '--name-only', commit, '--', *paths).stdout.decode().splitlines()
                untracked = run_git(root, 'ls-files', '--others', '--exclude-standard', '--', *paths).stdout.decode().splitlines()
                missing = [path for path in paths if not (root / path).is_file()]
            else:
                missing = [path for path in paths if run_git(root, 'cat-file', '-e', f'{commit}:{path}').returncode]
        hashes = source.get('sha256')
        if isinstance(hashes, str) and source.get('path'):
            hashes = {source['path']: hashes}
        hash_differences = []
        for path, expected in (hashes.items() if isinstance(hashes, dict) else []):
            if path not in paths or path in missing:
                continue
            if scope == 'local':
                content = (root / path).read_bytes()
            else:
                read = run_git(root, 'show', f'{commit}:{path}')
                if read.returncode:
                    continue
                content = read.stdout
            if hashlib.sha256(content).hexdigest() != expected:
                hash_differences.append(path)
        gaps = []
        if not baseline_id:
            gaps.append('Recorded source commit unavailable')
        if source.get('scope') == 'local':
            gaps.append('Local capture: commit alone does not reproduce its rendered inputs')
        if source.get('dirtyFiles'):
            gaps.append('Recorded dirty baseline requires original capture/hashes for an exact comparison')
        if len(related) > 1:
            gaps.append('Predecessor dependencies included; inspect each historical capture before a refresh')
        results.append({
            'artifact': name,
            'editingRecord': resolved.get(name),
            'historicalBaseline': bool(records[name].get('historicalBaseline')),
            'sourceCommitAvailable': bool(baseline_id),
            'recordedDependencyCount': len(paths),
            'changedTrackedPaths': changed,
            'localChangedPaths': dirty,
            'untrackedSourcePaths': untracked,
            'missingHistoricalPaths': missing,
            'hashDifferences': sorted(hash_differences),
            'candidateSourceDrift': bool(changed or dirty or untracked or missing or hash_differences),
            'limitations': gaps,
        })
    print(json.dumps({
        'settings': settings,
        'comparison': {'scope': scope, 'commit': commit, 'fileKey': file_key},
        'canonicalRecordCount': len(records),
        'legacyRecords': legacy,
        'supportingEvidenceFiles': supporting,
        'errors': errors,
        'records': results,
        'limitations': ['Recorded source inputs only; not a complete import graph.', 'No Figma canvas, dynamic content, rendered comparison or evidence-file verification performed.', 'No verification status or source baseline was changed.'],
    }, indent=2))
    return 1 if errors else 0


if __name__ == '__main__':
    raise SystemExit(main())
