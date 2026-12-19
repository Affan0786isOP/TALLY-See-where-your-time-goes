/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { selectTip } from './scripts/lumi-api.ts';

export default defineConfig(({ mode }) => ({
  server: mode === 'lumi' ? { host: '127.0.0.1', port: 5173, strictPort: true } : {},
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), {
    name: 'lumi-private',
    apply: 'serve',
    configureServer(server) {
      const key = process.env.HACKCLUB_AI_KEY;
      if (mode !== 'lumi' || !key) return;
      let next = 0;
      server.middlewares.use('/__lumi/coach', async (req, res) => {
        res.setHeader('Cache-Control', 'no-store');
        const fail = (code: number) => { res.statusCode = code; res.end(); };
        if (req.socket.remoteAddress !== '127.0.0.1' || req.headers.host !== '127.0.0.1:5173'
          || req.headers.origin !== 'http://127.0.0.1:5173') return fail(403);
        if (req.method !== 'POST' || req.url !== '/' || req.headers['content-type'] !== 'application/json') return fail(400);
        const size = Number(req.headers['content-length']);
        if (!(size > 0 && size <= 256)) return fail(413);
        if (Date.now() < next) return fail(429);
        next = Date.now() + 10000;
        try {
          let body = '';
          for await (const chunk of req) body += chunk;
          const tip = await selectTip(JSON.parse(body), key);
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(tip));
        } catch { fail(502); }
      });
    },
  }],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    env: {
      TZ: 'Asia/Kolkata',
    },
  },
}));
