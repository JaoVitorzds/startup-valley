import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

export const freePort = (port) =>
  new Promise((resolve) => {
    const probe = createServer();
    probe.once('error', () => resolve(false));
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
  });

export async function localReplica(port) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !(await freePort(port)))
    throw Error('Porta MongoDB indisponível.');
  const dbPath = resolve('.local/data');
  mkdirSync(dbPath, { recursive: true });
  const rs = await MongoMemoryReplSet.create({
    binary: { version: '8.0.16', checkMD5: true },
    instanceOpts: [{ port, dbPath, args: ['--wiredTigerCacheSizeGB', '0.25'] }],
    replSet: { count: 1, name: 'rs0', ip: '127.0.0.1', storageEngine: 'wiredTiger' },
  });
  if (rs.servers[0].instanceInfo.port !== port) {
    await rs.stop({ doCleanup: false });
    throw Error('A porta escolhida foi ocupada durante a inicialização.');
  }
  console.log('MongoDB rs0 pronto na porta', port);
  return rs;
}

if (import.meta.main) {
  if (!process.env.MONGO_URI)
    try {
      process.loadEnvFile('.env');
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  const port = Number(
    process.env.SV_DB_PORT ?? (process.env.MONGO_URI ? new URL(process.env.MONGO_URI).port : 27179),
  );
  const rs = await localReplica(port);
  let closing = false;
  const close = async () => {
    if (closing) return;
    closing = true;
    await rs.stop({ doCleanup: false });
    process.exit();
  };
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, close);
  // Remain active even when the supervisor running the process has no TTY.
  while (!closing) await delay(5000);
}
