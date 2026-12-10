import { defineConfig } from 'vite';
import { userSettingsFilePlugin } from './scripts/user-settings-server.mjs';
import { voiceIndexPlugin } from './scripts/voice-index.mjs';

// Relative asset URLs allow the same build to run under a packaged desktop WebView.
export default defineConfig({
  base: './',
  plugins: [userSettingsFilePlugin(), voiceIndexPlugin()],
  // SSR tests import individual modules and never need the browser entry pre-bundled.
  optimizeDeps: process.env.NODE_TEST_CONTEXT ? { noDiscovery: true, include: [] } : undefined,
});
