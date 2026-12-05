// SPDX-License-Identifier: GPL-3.0-or-later
// Test settings. Kept apart from vite.config.ts so that tests do not load the offline plugin.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify('0.0.0-test') },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
