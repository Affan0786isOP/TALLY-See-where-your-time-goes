import { defineConfig } from '@playwright/test';
import authority from './study-authority.config';

export default defineConfig({ ...authority, testMatch: ['profile-database.spec.ts', 'legacy-copy.spec.ts'] });
