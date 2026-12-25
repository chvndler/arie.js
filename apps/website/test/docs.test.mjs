import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';
import { components } from '../src/app/docs/components.ts';
import { references, types } from '../src/app/docs/reference.ts';

test('the docs cover both public entry points and every component prop', () => {
  const root = fileURLToPath(
    new URL('../../../package/arie-react/src/', import.meta.url)
  );
  const entries = [root + 'index.ts', root + 'core/index.ts'];
  const program = ts.createProgram(entries, {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const exportsFor = file =>
    checker.getExportsOfModule(
      checker.getSymbolAtLocation(program.getSourceFile(file))
    );
  const api = exportsFor(entries[0]);
  const names = new Set(api.map(s => s.name));
  const documented = new Set([
    ...Object.keys(components),
    ...Object.keys(types),
    ...references.flatMap(page => page.sections.map(s => s.title)),
  ]);
  for (const [name, { props }] of Object.entries(components)) {
    const symbol = api.find(s => s.name === name);
    assert.ok(symbol, name);
    const [param] = checker
      .getTypeOfSymbol(symbol)
      .getCallSignatures()[0]
      .getParameters();
    const keys = param
      ? checker
          .getTypeOfSymbol(param)
          .getProperties()
          .map(s => s.name)
      : [];
    assert.deepEqual(Object.keys(props).sort(), keys.sort(), name);
    if (names.has(name + 'Props')) documented.add(name + 'Props');
  }
  assert.deepEqual(documented, names);
  for (const symbol of exportsFor(entries[1]))
    assert.ok(documented.has(symbol.name), symbol.name);
});
