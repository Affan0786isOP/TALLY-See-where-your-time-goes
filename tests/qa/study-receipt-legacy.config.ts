import { defineConfig } from '@playwright/test';
import receipt from './study-receipt.config';

export default defineConfig({ ...receipt, testMatch: 'study-receipt-legacy.spec.ts' });
