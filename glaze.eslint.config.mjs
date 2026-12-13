// The website owns Glaze. The standalone animation package has no theme dependency.
import tseslint from 'typescript-eslint';
import glaze from './lib/glaze/lint/plugin.mjs';
import { LINT_IGNORES } from './lib/glaze/lint/value-rules.mjs';

export default [
  { ignores: [...LINT_IGNORES, '**/lib/glaze/lint/**'] },
  {
    files: ['apps/website/**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { glaze },
    processor: 'glaze/standalone',
    rules: glaze.configs.app.rules,
  },
  {
    files: [
      'apps/website/src/components/glaze/{ui,ai}/**',
      'apps/website/src/components/glaze/icon.tsx',
      'apps/website/src/lib/glaze/**',
    ],
    rules: glaze.configs.source.rules,
  },
];
