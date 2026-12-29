import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { freePort } from './db.mjs';

const [action, uid, confirmation] = process.argv.slice(2);
async function moderate() {
  const env = parseEnv(readFileSync('.env', 'utf8'));
  if (
    !/^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=rs0$/.test(env.MONGO_URI) ||
    !/^\w{1,48}$/.test(env.MONGO_DB) ||
    ['config', 'admin', 'local'].includes(env.MONGO_DB)
  )
    throw Error('A CLI aceita somente o banco local de desenvolvimento.');
  const client = new MongoClient(env.MONGO_URI, { serverSelectionTimeoutMS: 3600 });
  try {
    const db = client.db(env.MONGO_DB);
    if (action === 'list') {
      for await (const item of db
        .collection('reports')
        .find({ purgeAt: { $gt: new Date() } }, { projection: { target: 1, at: 1, reason: 1 } })
        .sort({ at: -1 })
        .limit(50)) {
        console.log(JSON.stringify(item).replace(/[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ''));
      }
      return;
    }
    if (!['suspend', 'resume'].includes(action) || !uid || confirmation !== '--confirm')
      throw Error('Use list, suspend ID --confirm ou resume ID --confirm.');
    if (!(await freePort(Number(env.PORT))))
      throw Error('Pare o jogo antes de alterar a conta. Mantenha apenas o MongoDB ligado.');
    const suspended = action === 'suspend';
    await client.withSession((session) =>
      session.withTransaction(async () => {
        const changed = await db
          .collection('users')
          .updateOne(
            { _id: uid, suspended: { $ne: suspended } },
            { $set: { suspended }, $inc: { revision: 1 } },
            { session },
          );
        if (!changed.matchedCount) throw Error('Conta ausente ou já no estado solicitado.');
        await db.collection('sessions').deleteMany({ user: uid }, { session });
        await db.collection('sanctions').insertOne(
          {
            _id: randomUUID(),
            target: uid,
            action,
            at: new Date(),
            purgeAt: new Date(Date.now() + 30 * 86400000),
          },
          { session },
        );
      }),
    );
    console.log(
      suspended ? 'Conta suspensa e sessões revogadas.' : 'Conta reativada. É necessário entrar novamente.',
    );
  } finally {
    await client.close();
  }
}
moderate().catch((e) => {
  console.error(e.name === 'Error' ? e.message : 'Falha local. Confira se o banco está ativo.');
  process.exitCode = 1;
});
