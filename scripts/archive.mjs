// Local-only logical archive. Never accept private URIs from command-line arguments.
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomUUID } from 'node:crypto';
import { BSON, MongoClient } from 'mongodb';
import { gzipSync, gunzipSync } from 'node:zlib';
import { basename, resolve } from 'node:path';
import assert from 'node:assert/strict';

const [cmd, arg, destination] = process.argv.slice(2);
const names = [
  'users',
  'companies',
  'places',
  'projects',
  'invites',
  'posters',
  'credentials',
  'ledger',
  'reports',
  'sanctions',
  'receipts',
  'migrations',
];
const backupRoot = resolve('.local/backups');
const ejson = (body) => BSON.EJSON.stringify(body, { relaxed: false });
const nameFor = () => new Date().toISOString().replace(/[:.]/g, '-') + '.ejson.gz';
const ephemeral = () => randomUUID().replaceAll('-', '').slice(0, 14);
function pathFor(file) {
  if (!/^[a-zA-Z0-9_-]+\.ejson\.gz$/.test(file))
    throw Error('Use somente o nome do arquivo em .local/backups.');
  return resolve(backupRoot, file);
}
async function dump(client, db, file) {
  const collections = {};
  // The project schema creates all indexes before accepting players.
  for (const name of names) {
    const indexes = await db.collection(name).listIndexes().toArray();
    collections[name] = {
      indexes: indexes
        .filter((index) => index.name !== '_id_')
        .map((index) =>
          Object.fromEntries(
            Object.entries(index).filter(([key]) =>
              ['key', 'name', 'unique', 'partialFilterExpression', 'expireAfterSeconds'].includes(key),
            ),
          ),
        ),
    };
  }
  await client.withSession((s) =>
    s.withTransaction(
      async () => {
        for (const name of names)
          collections[name].rows = await db
            .collection(name)
            .find({}, { session: s })
            .sort({ _id: 1 })
            .toArray();
      },
      { readConcern: { level: 'snapshot' } },
    ),
  );
  const payload = ejson({ format: 'startup-valley/1', created: new Date(), collections });
  const data = gzipSync(Buffer.from(payload));
  mkdirSync(backupRoot, { recursive: true, mode: 0o700 });
  writeFileSync(file, data, { flag: 'wx', mode: 0o600 });
  return collections;
}
async function restore(client, id, file) {
  if (!/^sv_restored_[A-Za-z0-9_]{1,40}$/.test(id ?? ''))
    throw Error('O destino precisa começar com sv_restored_ e ser inédito.');
  const db = client.db(id);
  if (await db.listCollections().hasNext()) throw Error('O banco de destino já existe. Escolha outro nome.');
  const archive = BSON.EJSON.parse(
    gunzipSync(readFileSync(file), { maxOutputLength: 128 * 1024 * 1024 }).toString(),
  );
  if (
    archive.format !== 'startup-valley/1' ||
    !names.every((n) => Array.isArray(archive.collections[n]?.rows))
  )
    throw Error('Arquivo incompatível.');
  for (const name of names) {
    await db.createCollection(name);
    const indexes = archive.collections[name].indexes;
    if (indexes.length) await db.collection(name).createIndexes(indexes);
  }
  await client.withSession((s) =>
    s.withTransaction(
      async () => {
        for (const name of names) {
          const rows = archive.collections[name].rows;
          if (rows.length) await db.collection(name).insertMany(rows, { session: s });
        }
      },
      { writeConcern: { w: 'majority' } },
    ),
  );
  return db;
}
async function verify(client) {
  const token = ephemeral();
  const input = client.db('sv_test_backup_' + token);
  const file = pathFor('validation_' + token + '.ejson.gz');
  const name = 'sv_restored_' + token;
  let restored;
  if (await input.listCollections().hasNext()) throw Error('Base de teste indisponível.');
  try {
    const { register } = await import('tsx/esm/api');
    const unregister = register();
    const { Store, makePlace } = await import('../apps/server/db.ts');
    unregister();
    await new Store(client, input.databaseName).boot();
    await input
      .collection('users')
      .insertOne({ _id: 'lia', id: 'lia', wallet: 385, xp: 20, company: 'ipe', revision: 4 });
    await input.collection('companies').insertOne({
      _id: 'ipe',
      id: 'ipe',
      members: ['lia', 'rui'],
      staff: ['nina'],
      rep: 65,
      cash: 300,
      revision: 2,
    });
    const home = makePlace('lia', 'Lia');
    home.items.push({ id: 'flor', kind: 'planta', x: 2, y: 3, rot: 2, v: 3 });
    await input.collection('places').insertOne({ ...home, _id: home.id, revision: 4 });
    await input.collection('projects').insertOne({
      _id: 'app',
      id: 'app',
      kind: 'dupla',
      phase: 'working',
      people: ['lia', 'rui'],
      revision: 1,
    });
    await input
      .collection('ledger')
      .insertOne({ _id: 'pagamento', source: 'app', recipient: 'lia', delta: 160, at: new Date() });
    await input.collection('sessions').insertOne({ _id: 'excluded', user: 'lia' });
    const before = await dump(client, input, file);
    restored = await restore(client, name, file);
    for (const n of names) {
      const rows = await restored.collection(n).find().sort({ _id: 1 }).toArray();
      assert.equal(ejson(rows) === ejson(before[n].rows), true, 'Conteúdo diferente após restaurar ' + n);
      assert.equal((await restored.collection(n).indexes()).length, before[n].indexes.length + 1);
    }
    assert.equal(await restored.collection('sessions').countDocuments(), 0);
    await assert.rejects(restore(client, name, file), /já existe/);
    await new Store(client, name).boot();
    console.log(
      'Restauração local confirmada. Doze coleções e índices conferidos, sessão excluída e regravação recusada.',
    );
  } finally {
    if (restored) await restored.dropDatabase();
    await input.dropDatabase();
    try {
      unlinkSync(file);
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  }
}
async function main() {
  const config = parseEnv(readFileSync('.env', 'utf8'));
  if (
    !/^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=rs0$/.test(config.MONGO_URI) ||
    !/^\w{1,48}$/.test(config.MONGO_DB) ||
    ['local', 'admin', 'config'].includes(config.MONGO_DB)
  )
    throw Error('Arquivo reservado à réplica de desenvolvimento em loopback.');
  const client = new MongoClient(config.MONGO_URI, { serverSelectionTimeoutMS: 5000, ignoreUndefined: true });
  try {
    await client.connect();
    if (cmd === 'backup') {
      const file = pathFor(arg || nameFor());
      await dump(client, client.db(config.MONGO_DB), file);
      console.log('Backup local salvo em .local/backups/' + basename(file));
    } else if (cmd === 'restore') {
      await restore(client, destination, pathFor(arg));
      console.log('Banco restaurado em ' + destination + '. Nenhuma configuração foi alterada.');
    } else if (cmd === 'verify') await verify(client);
    else throw Error('Use backup, restore ou verify.');
  } finally {
    await client.close();
  }
}
main().catch((e) => {
  console.error(e.name === 'Error' ? e.message : 'Falha de arquivo local: ' + e.name + ' ' + (e.code ?? ''));
  process.exitCode = 1;
});
