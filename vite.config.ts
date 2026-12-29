import { defineConfig } from 'vite';
import { closeSync, openSync, readSync, readdirSync } from 'node:fs';
import { userSettingsFilePlugin } from './scripts/user-settings-server.mjs';
import { attachMotion } from './scripts/voice-motion';
import { voiceIndexPlugin } from './scripts/voice-index.mjs';
import { voiceMediaPlugin } from './scripts/voice-media.mjs';

// Only the aspect ratio is needed to plan around an upcoming portrait.
// Read the PNG headers here rather than decoding every pose at battle start.
function portraitRatios() {
  const dir = new URL('./assets/image/character/', import.meta.url);
  const header = Buffer.alloc(24);
  const ratios:Record<string,number> = {};
  for (const file of readdirSync(dir)) {
    if (!/_\d+\.png$/i.test(file)) continue;
    const fd = openSync(new URL(file,dir),'r');
    try {
      if (readSync(fd,header) !== header.length || header.toString('ascii',12,16)!=='IHDR') continue;
      const width = header.readUInt32BE(16), height = header.readUInt32BE(20);
      if (width && height) ratios['character:'+file.slice(0,-4)] = width/height;
    } finally { closeSync(fd); }
  }
  return ratios;
}

// Relative asset URLs allow the same build to run under a packaged desktop WebView.
export default defineConfig({
  base: './',
  define: { __PORTRAIT_RATIOS__: JSON.stringify(portraitRatios()) },
  // Keep the unselected image set out of the JS bundle, including small PNGs.
  build: { assetsInlineLimit: file => /\/assets\/image\/(?:icon|ui)\/.*\.png$/i.test(file.replaceAll('\\', '/')) ? false : undefined },
  plugins: [userSettingsFilePlugin(), voiceIndexPlugin(attachMotion), voiceMediaPlugin()],
  // SSR tests import individual modules and never need the browser entry pre-bundled.
  optimizeDeps: process.env.NODE_TEST_CONTEXT ? { noDiscovery: true, include: [] } : undefined,
});
