import { defineConfig } from '@playwright/test';
import assistance from './playwright.customer-assistance.config';

export default defineConfig({ ...assistance, testMatch: ['pro-credentials.spec.ts', 'customer-assistance.spec.ts'] });
