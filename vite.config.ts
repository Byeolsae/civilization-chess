import { roomHandler } from './api/pvp';
import { defineConfig,loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), { name:'local-pvp', async configureServer(server) {
    const {localPvp}=await import('./cloudflare/local.mjs');
    const {store,queue,close,auth,resolve}=localPvp(loadEnv(server.config.mode,process.cwd(),['GOOGLE_','DISCORD_']));
    server.httpServer?.once('close',close);
    server.middlewares.use('/api/auth',auth);
    server.middlewares.use('/api/pvp',roomHandler(store,queue,resolve));
  } }],
  // Keep this standalone app independent from the parent project's PostCSS setup.
  css: { postcss: { plugins: [] } },
});
