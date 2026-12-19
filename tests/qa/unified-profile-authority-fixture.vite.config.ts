import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: 'test-results/unified-profile-authority-fixture-dist',
    emptyOutDir: true,
    rollupOptions: { input: 'tests/qa/unified-profile-authority-fixture.html' },
  },
});
