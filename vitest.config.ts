import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    // Unit tests provide their own credentials and local endpoints.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      SUPABASE_SECRET_KEY: '',
      AI_TUTOR_ENABLED: 'false',
      AI_CHAT_PRIMARY_PROVIDER: '',
      AI_CHAT_PRIMARY_MODEL: '',
      AI_CHAT_PRIMARY_KEY: '',
      AI_CHAT_SECONDARY_KEY: '',
      AI_VOICE_PRIMARY_KEY: '',
      AI_VOICE_SECONDARY_KEY: '',
      GEMINI_API_KEY: '',
      GEMINI_VOICE_API_KEY: '',
      TELEGRAM_BOT_TOKEN: '',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Route tests run outside Next's react-server module resolution.
      'server-only': path.resolve(__dirname, 'node_modules/next/dist/compiled/server-only/empty.js'),
    },
  },
});
