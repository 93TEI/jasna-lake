import { defineConfig } from 'vite';
export default defineConfig({
  server: { proxy: { "/ws": { target: "http://localhost:3001", ws: true } } },
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
});
