// Each browser check gets its own save slots and settings, even on an existing Vite host.
async function openTestGame(page) {
  const files = new Map();
  await page.route('**/__stts/**', async route => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    if (!['run-saves', 'user-settings'].includes(name)) return route.abort();
    const method = route.request().method();
    if (method === 'PUT') files.set(name, route.request().postData());
    if (method === 'DELETE') files.delete(name);
    await route.fulfill({ json: {
      protocol: `stts.${name}-file.v1`, token: 'test', exists: files.has(name), contents: files.get(name) ?? null,
    } });
  });
  await page.route('**/src/main.ts*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const constructor = 'new Phaser.Game(config)';
    if (!source.includes(constructor)) throw new Error('The test could not locate the Phaser game constructor in src/main.ts');
    await route.fulfill({ response, body: source.replace(constructor, 'window.testGame = ' + constructor) });
  });
  await page.goto(process.env.GAME_TEST_URL || 'http://127.0.0.1:5175');
}

async function startFreshBattle(page) {
  await page.evaluate(() => {
    window.testGame.scene.getScene('TitleScene').scene.start('BattleScene', { freshRun: true });
  });
}

module.exports = { openTestGame, startFreshBattle };
