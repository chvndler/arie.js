import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const external = [/^react($|\/)/, /^react-dom($|\/)/];

export default defineConfig({
  build: {
    sourcemap: true,
    minify: false,
    // Watch rebuilds must not wipe the tsc-emitted dist/types.
    emptyOutDir: !process.argv.includes('--watch'),
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        core: resolve(import.meta.dirname, 'src/core/index.ts'),
      },
      formats: ['es', 'cjs'],
      fileName: (format, name) => `${name}.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rolldownOptions: {
      external,
      output: {
        // React Server Components: hooks must be imported from a client module.
        banner: chunk => (chunk.name === 'index' ? "'use client';" : ''),
      },
    },
  },
});
