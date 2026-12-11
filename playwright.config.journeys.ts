import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  testDir: './tests/e2e',
  testIgnore: [],
  maxFailures: 0,
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3102',
    url: 'http://127.0.0.1:3102/login',
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      AI_TUTOR_ENABLED: 'false',
      DEVATLAS_COURSE_RELEASE: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      E2E_EMAIL: '',
      E2E_PASSWORD: '',
    },
  },
  use: { ...base.use, baseURL: 'http://127.0.0.1:3102' },
});
