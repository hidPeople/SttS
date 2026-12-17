import { defineConfig } from 'vite';
import { userSettingsFilePlugin } from './scripts/user-settings-server.mjs';
import { attachMotion } from './scripts/voice-motion';
import { voiceIndexPlugin } from './scripts/voice-index.mjs';
import { voiceMediaPlugin } from './scripts/voice-media.mjs';

// Relative asset URLs allow the same build to run under a packaged desktop WebView.
export default defineConfig({
  base: './',
  // Keep the unselected image set out of the JS bundle, including small PNGs.
  build: { assetsInlineLimit: file => /\/assets\/image\/(?:icon|ui)\/.*\.png$/i.test(file.replaceAll('\\', '/')) ? false : undefined },
  plugins: [userSettingsFilePlugin(), voiceIndexPlugin(attachMotion), voiceMediaPlugin()],
  // SSR tests import individual modules and never need the browser entry pre-bundled.
  optimizeDeps: process.env.NODE_TEST_CONTEXT ? { noDiscovery: true, include: [] } : undefined,
});
