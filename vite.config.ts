import { defineConfig } from 'vite';
const api = 'http://127.0.0.1:' + (process.env.PORT || 2567);
export default defineConfig({
  publicDir: 'assets/dist',
  server: {
    watch: { ignored: ['**/.local/**'] },
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': api,
      '/matchmake': api,
      '/ready': api,
      '/health': api,
      '^/(?!@|apps|assets|art|packages|node_modules|src|vite)[^/]+/[^/?]+\\?sessionId': {
        target: api,
        ws: true,
      },
    },
  },
  build: { chunkSizeWarningLimit: 1900 },
});
