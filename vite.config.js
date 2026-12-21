import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  esbuild: { charset: 'utf8' },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
