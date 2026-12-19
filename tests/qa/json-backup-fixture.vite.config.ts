import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: 'test-results/json-backup-fixture-dist',
    emptyOutDir: true,
    rollupOptions: { input: 'tests/qa/json-backup-fixture.html' },
  },
});
