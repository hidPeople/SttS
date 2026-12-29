import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'vite';

// These scenarios exercise combat logic inside Phaser. Interactive UI checks are separate.
const scenarios = ['aftershocks-consumption', 'ep-setters', 'ineffective-ep-damage',
  'initial-ep-progress', 'sensitivity-levels', 'status-effects'];
const server = process.env.GAME_TEST_URL ? undefined : await createServer({
  server: { host: '127.0.0.1', port: 5175, open: false, hmr: false },
});
try {
  await server?.listen();
  const url = process.env.GAME_TEST_URL || server.resolvedUrls.local[0];
  for (const name of scenarios) {
    console.log(`\n${name}`);
    const child = spawn(process.execPath, [`tests/${name}.cjs`], {
      env: { ...process.env, GAME_TEST_URL: url }, stdio: 'inherit', windowsHide: true,
    });
    const [code] = await once(child, 'exit');
    if (code !== 0) process.exitCode = 1;
  }
} finally {
  await server?.close();
}
