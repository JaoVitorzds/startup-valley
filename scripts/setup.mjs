import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, openSync, closeSync, unlinkSync, mkdirSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { parseEnv } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const mode = process.argv[2] ?? 'start';
const base = '.local/',
  meta = base + 'worker.json',
  lock = base + 'setup.pid';
mkdirSync(base, { recursive: true, mode: 0o700 });
const read = (path) => readFileSync(path, 'utf8');
const running = (pid) => {
  try {
    if (!Number.isSafeInteger(pid) || pid < 1) return false;
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
function owner() {
  try {
    const data = JSON.parse(read(meta));
    if (running(data.pid) && /^[a-z0-9-]+$/.test(data.nonce)) return data;
  } catch {}
}
function command(args) {
  const winNpm = fileURLToPath(new URL('./node_modules/npm/bin/npm-cli.js', pathToFileURL(process.execPath)));
  const cli =
    process.env.npm_execpath ?? (process.platform === 'win32' && existsSync(winNpm) ? winNpm : undefined);
  const run = cli?.endsWith('npm-cli.js')
    ? spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit', windowsHide: true })
    : spawnSync('npm', args, { stdio: 'inherit', windowsHide: true, shell: process.platform === 'win32' });
  if (run.status !== 0) throw Error('Falha em npm ' + args.join(' '));
}
function installed() {
  try {
    const lock = JSON.parse(read('package-lock.json')).packages;
    const disk = JSON.parse(read('node_modules/.package-lock.json')).packages;
    return (
      Object.entries(lock).every(
        ([key, row]) =>
          !key ||
          (!disk[key] && row.optional) ||
          (row.version === disk[key]?.version &&
            row.integrity === disk[key]?.integrity &&
            existsSync(key + '/package.json')),
      ) && Object.keys(disk).every((key) => lock[key])
    );
  } catch {
    return false;
  }
}
function install() {
  if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Use Node.js 24 ou 26 LTS.');
  const stamp = base + 'lock.digest';
  const digest = createHash('sha256').update(read('package-lock.json')).digest('hex');
  if (!installed() || (existsSync(stamp) && read(stamp) !== digest)) {
    command(['ci', '--include=dev', '--no-audit', '--no-fund', '--fetch-retries=2']);
  }
  writeFileSync(stamp, digest);
}
async function configure() {
  const { freePort } = await import('./db.mjs');
  async function choose(start) {
    for (let port = start; port < start + 80; port++) if (await freePort(port)) return port;
    throw Error('Sem porta livre na faixa local.');
  }
  if (!existsSync('.env')) {
    const port = await choose(2567),
      db = await choose(27179);
    const body = [
      'PORT=' + port,
      'ORIGIN=http://127.0.0.1:' + port,
      'MONGO_URI=mongodb://127.0.0.1:' + db + '/?replicaSet=rs0',
      'MONGO_DB=valley',
      'SESSION_SECRET=' + randomBytes(48).toString('hex'),
      '',
    ];
    writeFileSync('.env', body.join('\n'), { flag: 'wx', mode: 0o600 });
  }
  const env = config();
  if (!(await freePort(Number(env.PORT))))
    throw Error(
      'A porta HTTP de .env já está ocupada. Use npm run doctor e escolha outra porta para PORT e ORIGIN se necessário.',
    );
  if (!(await freePort(Number(new URL(env.MONGO_URI).port))))
    throw Error(
      'A porta MongoDB de .env está em uso. A preparação não substitui bancos já ativos. Consulte docs/OPERACAO.md.',
    );
  return env;
}
function config() {
  const env = parseEnv(read('.env'));
  if (
    !/^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=rs0$/.test(env.MONGO_URI) ||
    !/^\w{1,48}$/.test(env.MONGO_DB) ||
    ['config', 'admin', 'local'].includes(env.MONGO_DB) ||
    !/^\d{4,5}$/.test(env.PORT) ||
    Number(env.PORT) > 65535 ||
    Number(env.PORT) < 1024 ||
    env.ORIGIN !== 'http://127.0.0.1:' + env.PORT ||
    !(env.SESSION_SECRET?.length >= 24)
  )
    throw Error(
      'Configuração local inválida. Veja .env.example e mantenha o Atlas separado do desenvolvimento.',
    );
  return env;
}
async function ping(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2800) });
    return r.ok && (await r.json()).ok === true;
  } catch {
    return false;
  }
}
async function ready(origin, ms) {
  const end = Date.now() + ms;
  do {
    if ((await ping(origin + '/ready')) && (await ping(origin + '/health'))) {
      console.log('Startup Valley pronto em ' + origin);
      return;
    }
    if (!owner() && existsSync(base + 'failed')) break;
    await wait(450);
  } while (Date.now() < end);
  throw Error('Falha ao iniciar. Confira .local/worker.log e npm run doctor.');
}
async function doctor() {
  console.log('Node', process.version, process.platform, process.arch);
  console.log('Compilação:', existsSync('dist/index.html') ? 'presente' : 'ausente');
  console.log('Supervisor local:', owner()?.pid ?? 'inativo');
  if (!existsSync('.env')) throw Error('Execute o setup primeiro para configurar .env.');
  const env = config();
  const health = await ping(env.ORIGIN + '/health'),
    ready = await ping(env.ORIGIN + '/ready');
  console.log('HTTP', env.ORIGIN, '/health', health, '/ready', ready);
  const { MongoClient } = await import('mongodb');
  const client = new MongoClient(env.MONGO_URI, { serverSelectionTimeoutMS: 3500 });
  try {
    const db = client.db(env.MONGO_DB);
    const info = await db.command({ hello: 1 });
    const lobbies = await db.collection('places').countDocuments({ _id: 'lobby' });
    const versions = await db.collection('migrations').countDocuments();
    console.log(
      'Replica set:',
      info.setName,
      'primário:',
      info.isWritablePrimary,
      'salão inicial:',
      lobbies,
      'migrações:',
      versions,
    );
    if (!health || !ready || !info.isWritablePrimary || lobbies !== 1 || !versions) process.exitCode = 1;
  } finally {
    await client.close();
  }
}
async function worker() {
  const env = config(),
    nonce = process.argv[3],
    stop = base + nonce + '.stop';
  const { localReplica } = await import('./db.mjs');
  writeFileSync(meta, JSON.stringify({ nonce, pid: process.pid, origin: env.ORIGIN }), { mode: 0o600 });
  let rs,
    child,
    stopping = false;
  const close = () => {
    stopping = true;
  };
  process.once('SIGTERM', close);
  process.once('SIGINT', close);
  try {
    rs = await localReplica(Number(new URL(env.MONGO_URI).port));
    child = spawn(process.execPath, ['--import', 'tsx', 'apps/server/index.ts'], {
      env: { ...process.env, ...env, HOST: '127.0.0.1', NODE_ENV: 'development', RENDER: '' },
      windowsHide: true,
      stdio: 'inherit',
    });
    child.once('error', close);
    while (!stopping && !existsSync(stop)) {
      if (child.exitCode !== null || child.signalCode !== null)
        throw Error('Processo do servidor encerrado.');
      await wait(350);
    }
  } catch (e) {
    writeFileSync(base + 'failed', '1');
    throw e;
  } finally {
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      child.kill();
      for (let i = 0; i < 60 && child.exitCode === null && child.signalCode === null; i++) await wait(150);
    }
    await rs?.stop({ doCleanup: false });
    if (existsSync(stop)) unlinkSync(stop);
    if (owner()?.nonce === nonce) unlinkSync(meta);
  }
}
async function start() {
  for (let i = 0; existsSync(lock); i++) {
    if (i > 480) throw Error('Já existe uma preparação em andamento.');
    await wait(500);
    if (existsSync(lock) && !running(Number(read(lock)))) unlinkSync(lock);
  }
  writeFileSync(lock, String(process.pid), { flag: 'wx' });
  try {
    if (owner()) {
      await ready(config().ORIGIN, 20000);
      return;
    }
    install();
    const env = await configure();
    command(['run', 'build']);
    const log = openSync(base + 'worker.log', 'a', 0o600);
    if (existsSync(base + 'failed')) unlinkSync(base + 'failed');
    const nonce = randomUUID();
    const child = spawn(process.execPath, ['scripts/setup.mjs', 'worker', nonce], {
      detached: true,
      stdio: ['ignore', log, log],
      windowsHide: true,
    });
    child.unref();
    closeSync(log);
    try {
      await ready(env.ORIGIN, 240000);
    } catch (e) {
      if (owner()?.nonce === nonce) writeFileSync(base + nonce + '.stop', '');
      throw e;
    }
  } finally {
    if (existsSync(lock) && read(lock) === String(process.pid)) unlinkSync(lock);
  }
}
async function stop() {
  const app = owner();
  if (!app) {
    console.log('Nenhum serviço do setup em execução.');
    return;
  }
  writeFileSync(base + app.nonce + '.stop', '');
  for (let i = 0; i < 100; i++) {
    if (owner()?.nonce !== app.nonce) {
      console.log('Servidor e banco parados. Dados locais preservados.');
      return;
    }
    await wait(250);
  }
  throw Error('O encerramento ainda não foi confirmado. Consulte o diagnóstico.');
}
try {
  if (mode === 'start') await start();
  else if (mode === 'worker') await worker();
  else if (mode === 'stop') await stop();
  else if (mode === 'doctor') await doctor();
  else throw Error('Comando desconhecido.');
} catch (e) {
  console.error(
    e.name === 'Error'
      ? e.message
      : 'Falha em ' +
          mode +
          ' (' +
          e.name +
          '). Verifique a configuração local e a disponibilidade dos serviços.',
  );
  process.exitCode = 1;
}
