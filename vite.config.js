import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works from any folder/subpath
  base: './',
  // Compile JSX for Preact without a plugin
  oxc: {
    jsx: { runtime: 'automatic', importSource: 'preact' },
  },
});
