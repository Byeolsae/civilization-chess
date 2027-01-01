import { roomHandler } from './api/pvp';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), { name:'local-pvp', async configureServer(server) {
    const {localPvp}=await import('./cloudflare/local.mjs');
    const {store,queue,close}=localPvp();
    server.httpServer?.once('close',close);
    server.middlewares.use('/api/pvp',roomHandler(store,queue));
  } }],
  // Keep this standalone app independent from the parent project's PostCSS setup.
  css: { postcss: { plugins: [] } },
});
