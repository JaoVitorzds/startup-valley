// Local only. One Chromium page and 19 independent Colyseus peers.
import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { MongoClient } from 'mongodb';
import { chromium, expect } from '@playwright/test';
delete globalThis.WebSocket;
const { Client } = await import('@colyseus/sdk');
assert.match(process.env.MONGO_URI ?? '', /^mongodb:\/\/(localhost|127\.0\.0\.1):[0-9]+\//);
const dbName = 'sv_test_load_' + randomUUID().replaceAll('-', '');
const mongo = new MongoClient(process.env.MONGO_URI);
const origin = 'http://127.0.0.1:2597';
const server = spawn(process.execPath, ['--import', 'tsx', 'apps/server/index.ts'], {
  env: {
    ...process.env,
    HOST: '127.0.0.1',
    PORT: '2597',
    ORIGIN: origin,
    MONGO_DB: dbName,
    NODE_ENV: 'test',
    SV_FAST_WALK: '1',
  },
  windowsHide: true,
  stdio: ['ignore', 'inherit', 'inherit'],
});
let browser;
const peers = [],
  latencies = [];
async function until(testFail) {
  for (let i = 0; i < 160; i++) {
    if (await testFail()) return;
    await wait(100);
  }
  throw Error('Tempo esgotado');
}
try {
  await until(() =>
    fetch(origin + '/ready')
      .then((r) => r.ok)
      .catch(() => false),
  );
  assert.equal(server.exitCode, null);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const memory = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return {
      heapMiB: +((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576).toFixed(2),
      ...(await cdp.send('Memory.getDOMCounters')),
    };
  };
  const click = (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 5000 });
  await page.goto(origin);
  await click('Entrar');
  await page.getByLabel('Nome de exibição').fill('Jade');
  await click('Jogar como visitante');
  await expect(page.locator('.sv-wallet')).toBeVisible();
  console.log(
    'Bytes',
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .concat(performance.getEntriesByType('navigation'))
        .reduce((n, r) => n + r.transferSize, 0),
    ),
  );
  let count = 0;
  for (let i = 0; i < 19; i++) {
    const response = await fetch(origin + '/api/guest', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert(response.ok);
    const Cookie = response.headers.get('set-cookie').split(';')[0];
    const room = await new Client(origin, { headers: { Origin: origin, Cookie } }).joinOrCreate('valley');
    peers.push(room);
    room.onMessage('state', () => {});
    room.onMessage('notice', () => {});
    room.onMessage('chat', () => {});
    room.onMessage('reply', () => {});
    room.onMessage('frame', (f) => {
      count = f.length;
    });
  }
  await until(() => count === 20);
  console.log('Players', count);
  const sample = async (width, height) => {
    await page.setViewportSize({ width, height });
    await wait(500);
    for (let i = 0; i < peers.length; i++)
      peers[i].send('act', {
        type: 'walk',
        target: ['left', 'right', 'bar', 'lift'][i % 4],
        requestId: randomUUID(),
      });
    console.log(
      width,
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            const frames = [];
            let last, start;
            function frame(t) {
              if (last) frames.push(t - last);
              last = t;
              start ??= t;
              if (t - start < 5000) requestAnimationFrame(frame);
              else
                resolve({
                  fps: Math.round((1000 * frames.length) / (t - start)),
                  p95ms: +frames.sort((a, b) => a - b)[Math.floor(0.95 * frames.length)].toFixed(2),
                });
            }
            requestAnimationFrame(frame);
          }),
      ),
    );
  };
  await sample(1440, 900);
  await sample(390, 844);
  await page.setViewportSize({ width: 1440, height: 900 });
  await wait(600);
  // Warm up menus and camera controls before comparing listener counts.
  await click('Opções');
  await click('Menos zoom');
  await click('Recentrar');
  await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  await wait(1700);
  await cdp.send('Page.setWebLifecycleState', { state: 'active' });
  await page.bringToFront();
  await click('Falar');
  await page.keyboard.press('Escape');
  await wait(2000);
  console.log('Após retomar a aba, antes das trocas', await memory());
  for (let i = 0; i < 30; i++) {
    await click('Elevador');
    const dest = page
      .locator('.sv-destination')
      .filter({ hasText: i % 2 ? 'Salão e café' : 'Meu apartamento' });
    await dest.waitFor({ timeout: 7000 });
    const at = performance.now();
    await dest.click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Computador', exact: true })).toHaveCount(i % 2 ? 0 : 1);
    latencies.push(Math.round(performance.now() - at));
  }
  await until(() => count === 20);
  await wait(3600);
  console.log(
    'Depois',
    await memory(),
    'Trocas',
    latencies.length,
    'p95 ms',
    latencies.sort((a, b) => a - b)[28],
  );
} finally {
  await browser?.close();
  await Promise.allSettled(peers.map((p) => p.leave()));
  server.kill();
  await mongo.db(dbName).dropDatabase();
  await mongo.close();
}
