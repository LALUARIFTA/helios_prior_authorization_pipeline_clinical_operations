import { defineConfig } from 'vite';
import tailwindcss from 'tailwindcss';

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
  css: {
    postcss: { plugins: [tailwindcss()] },
  },
});
