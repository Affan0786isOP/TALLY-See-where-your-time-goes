import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'test-results/restore-file-review-fixture-dist',
    emptyOutDir: true,
    rollupOptions: { input: 'tests/qa/restore-file-review-fixture.html' },
  },
});
