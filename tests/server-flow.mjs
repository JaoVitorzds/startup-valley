// Run with node --import tsx tests/server-flow.mjs. Isolated local replica set only.
import 'dotenv/config';
import { randomUUID, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { brief, correct } from '../packages/content/jobs.ts';

// The SDK fallback transport accepts custom Origin and Cookie headers in Node.
delete globalThis.WebSocket;
const { Client } = await import('@colyseus/sdk');
const origin = 'http://127.0.0.1:2587';
const dbName = 'sv_test_' + randomUUID().replaceAll('-', '');
assert.match(process.env.MONGO_URI, /^mongodb:\/\/(localhost|127\.0\.0\.1):[0-9]+\//);
const mongo = new MongoClient(process.env.MONGO_URI);
const db = mongo.db(dbName);
const speed = Number(process.env.SV_TEST_SPEED || 30);
const epoch = String(Date.now());
let child;
const active = new Set();
async function until(check, reason, timeout = 5000) {
  const limit = Date.now() + timeout;
  while (!(await check())) {
    if (Date.now() > limit) throw Error(reason);
    await wait(30);
  }
}
async function boot() {
  child = spawn(process.execPath, ['--import', 'tsx', 'apps/server/index.ts'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '2587',
      ORIGIN: origin,
      MONGO_DB: dbName,
      NODE_ENV: 'test',
      SV_TIME_SCALE: String(speed),
      SV_TEST_EPOCH: epoch,
      SV_FAST_WALK: '1',
    },
    windowsHide: true,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  await until(
    async () => {
      if (child.exitCode !== null) throw Error('Servidor encerrou.');
      return fetch(origin + '/ready')
        .then((r) => r.ok)
        .catch(() => false);
    },
    'Tempo de inicialização excedido',
    15000,
  );
}
async function stop() {
  for (const room of active) await room.leave().catch(() => {});
  active.clear();
  if (child && child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit');
    child.kill();
    await exit;
  }
}
class Player {
  cookie = '';
  messages = [];
  async api(mode, data = {}) {
    const res = await fetch(origin + '/api/' + mode, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: this.cookie },
      body: JSON.stringify(data),
    });
    const session = res.headers.get('set-cookie');
    if (session) this.cookie = session.split(';')[0];
    const result = await res.json();
    assert.equal(res.ok, true, result.error);
    return result;
  }
  async refuseSignup(data) {
    const res = await fetch(origin + '/api/guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: this.cookie },
      body: JSON.stringify(data),
    });
    assert.equal(res.status, 400);
    assert.equal(res.headers.get('set-cookie'), null);
    assert((await res.json()).error);
  }
  async join() {
    this.state = null;
    const room = await new Client(origin, { headers: { Origin: origin, Cookie: this.cookie } }).joinOrCreate(
      'valley',
    );
    this.room = room;
    active.add(room);
    room.onMessage('state', (s) => {
      this.state = s;
    });
    room.onMessage('frame', (f) => {
      this.frame = f;
    });
    room.onMessage('notice', () => {});
    room.onMessage('chat', (m) => this.messages.push(m));
    this.pending = new Map();
    room.onMessage('reply', (r) => this.pending.get(r.requestId)?.(r));
    await until(() => this.state, 'Sem snapshot');
  }
  async create(name) {
    this.id = (await this.api('guest')).id;
    await this.join();
    await this.ok({ type: 'profile', text: name });
    this.credentials = { login: 'test_' + name, password: randomBytes(18).toString('hex') };
    await this.api('link', this.credentials);
  }
  async send(a, key = randomUUID()) {
    const response = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Sem retorno ' + a.type)), 7000);
      this.pending.set(key, (r) => {
        this.pending.delete(key);
        clearTimeout(timeout);
        resolve(r);
      });
      this.room.send('act', { ...a, requestId: key });
    });
    return response;
  }
  async ok(a, key) {
    const result = await this.send(a, key);
    assert(!result.error, JSON.stringify(a) + ' ' + result.error);
    return result;
  }
  async walk(target) {
    assert.equal((await this.ok({ type: 'walk', target })).use, target);
  }
  async go(id) {
    await this.walk('lift');
    await this.ok({ type: 'travel', id });
  }
  async pc() {
    const stations = this.state.place.items.filter((i) => i.kind === 'posto' && i.x !== null);
    const target = stations[this.state.job?.people.indexOf(this.id) === 1 ? 1 : 0].id;
    const r = await this.ok({ type: 'walk', target });
    assert(stations.some((s) => s.id === r.use));
  }
  async work(kind, args = {}, role = 0) {
    const variant = this.state.job?.variant ?? this.state.me.history.length % 3;
    const choice = brief(kind, variant, role).options.find((c) => correct(kind, variant, role, c));
    return this.ok({ type: 'start', kind, choice, ...args });
  }
  async finish() {
    const { id, end } = this.state.job;
    await wait(Math.max(0, end - this.state.now) / speed + 80);
    await this.ok({ type: 'publish', id });
  }
  async solo(kind) {
    await this.work(kind);
    await this.finish();
  }
  async invite(kind) {
    await until(() => this.state.invites.some((i) => i.kind === kind), 'Convite ausente ' + kind);
    return this.state.invites.find((i) => i.kind === kind).id;
  }
}
async function wardrobeFlow() {
  const look = {
    skin: 7,
    hair: 10,
    color: 8,
    top: 9,
    pants: 4,
    accessory: 2,
    eyes: 4,
    glasses: 3,
    hat: 5,
    shoes: 6,
  };
  const person = { name: 'Íris', look };
  const account = { login: 'iris_01', password: randomBytes(18).toString('hex') };
  const [owner, visitor, duplicate] = [new Player(), new Player(), new Player()];
  const count = () =>
    Promise.all(
      ['users', 'places', 'ledger', 'sessions', 'credentials'].map((key) =>
        db.collection(key).countDocuments(),
      ),
    );
  const before = await count();
  await owner.refuseSignup({ ...person, name: ' ' });
  await owner.refuseSignup({ ...person, login: 'iris' });
  await owner.refuseSignup({ ...person, look: { ...look, shoes: 18 } });
  await owner.refuseSignup({ ...person, look: { ...look, shoes: 7 } });
  await owner.refuseSignup({ ...person, owned: ['shoes:7'] });
  assert.deepEqual(await count(), before);

  owner.id = (await owner.api('guest', { ...person, ...account })).id;
  const after = await count();
  assert.deepEqual(
    after,
    before.map((n) => n + 1),
  );
  await duplicate.refuseSignup({ ...person, ...account, login: 'IRIS_01' });
  await owner.refuseSignup({ ...person, name: 'Outra pessoa' });
  assert.deepEqual(await count(), after);
  assert.equal((await owner.api('guest')).id, owner.id);
  await owner.join();
  assert.equal(owner.state.me.linked, true);
  assert.equal(owner.state.me.name, person.name);
  assert.deepEqual(owner.state.me.look, look);
  assert.deepEqual(owner.state.me.owned, []);
  assert.equal(owner.state.me.wallet, 300);
  assert.equal((await db.collection('places').findOne({ owner: owner.id })).name, 'Apê de Íris');

  visitor.id = (await visitor.api('guest', { ...person, name: 'Eva' })).id;
  await visitor.join();
  assert.equal(visitor.state.me.linked, false);
  assert.deepEqual(visitor.state.me.look, look);
  const style = { ...look, shoes: 7 };
  const profile = { type: 'profile', text: 'Íris', look: style };
  assert((await owner.send(profile)).error);
  assert((await owner.send({ type: 'outfit', kind: 'shoes:0' })).error);
  assert((await owner.send({ type: 'outfit', kind: 'shoes:15' })).error);
  assert((await owner.send({ type: 'outfit', kind: 'shoes:7', price: 0 })).error);
  const second = new Player();
  second.cookie = owner.cookie;
  await second.join();
  const buy = { type: 'outfit', kind: 'shoes:7' };
  const keys = [randomUUID(), randomUUID()];
  const result = await Promise.all([owner.send(buy, keys[0]), second.send(buy, keys[1])]);
  assert.equal(result.filter((x) => !x.error).length, 1);
  const key = keys[result.findIndex((x) => !x.error)];
  await owner.ok(buy, key);
  assert.deepEqual(owner.state.me.owned, ['shoes:7']);
  assert.equal(owner.state.me.wallet, 225);
  assert.deepEqual(owner.state.me.look, look);
  await owner.ok(profile);
  await until(
    () => visitor.frame?.some((actor) => actor.id === owner.id && actor.look.shoes === 7),
    'O novo visual não apareceu para a visita',
  );
  const publicActor = visitor.frame.find((actor) => actor.id === owner.id);
  assert(!('wallet' in publicActor) && !('owned' in publicActor));
  assert((await visitor.send(profile)).error);
  await owner.ok({ type: 'outfit', kind: 'hat:9' });
  assert.equal(owner.state.me.wallet, 65);
  assert.match((await owner.send({ type: 'outfit', kind: 'hair:12' })).error, /Saldo insuficiente/);
  assert.equal(await db.collection('ledger').countDocuments({ recipient: owner.id }), 3);
  await stop();

  // Reconstruct a pre-wardrobe document in the isolated test database only.
  const legacy = { skin: 2, hair: 3, color: 3, top: 1, pants: 2, accessory: 1 };
  await db
    .collection('users')
    .updateOne({ _id: visitor.id }, { $set: { look: legacy }, $unset: { owned: '' } });
  await boot();
  assert.equal((await duplicate.api('login', account)).id, owner.id);
  await duplicate.join();
  assert.equal(duplicate.state.me.wallet, 65);
  assert.deepEqual(duplicate.state.me.look, style);
  assert.deepEqual(duplicate.state.me.owned, ['shoes:7', 'hat:9']);
  await visitor.join();
  assert.deepEqual(visitor.state.me.owned, []);
  assert.deepEqual(visitor.state.me.look, { ...legacy, accessory: 3, glasses: 1, eyes: 0, hat: 0, shoes: 0 });
  assert.equal(visitor.state.me.wallet, 300);
  console.log(
    'OK • criação personalizada, compra única, privacidade, saldo, persistência e aparência antiga',
  );
}
async function run() {
  await boot();
  const [a, b, v] = [new Player(), new Player(), new Player()];
  await a.create('Ana');
  await b.create('Beto');
  await v.create('Vivi');
  await a.ok({ type: 'chat', text: 'ação, café, amanhã' });
  await until(() => b.messages.at(-1)?.text === 'ação, café, amanhã', 'Chat não recebido');
  await a.walk('left');
  await until(() => a.frame.some((x) => x.id === a.id && x.anim === 'sit'), 'Não sentou');
  console.log('OK • sessão, vínculo, chat UTF-8 e assento');
  await a.walk('bar');
  await a.ok({ type: 'take', kind: 'menu' });
  await a.go('home');
  await a.pc();
  await a.work('menu');
  const job = a.state.job;
  await wait(25000 / speed + 80);
  const publishKey = randomUUID();
  const second = new Player();
  second.cookie = a.cookie;
  await second.join();
  await until(() => second.frame?.length === 1, 'Presença duplicada');
  const pub = { type: 'publish', id: job.id };
  const replies = await Promise.all([a.send(pub, publishKey), second.send(pub)]);
  assert.equal(replies.filter((r) => !r.error).length, 1);
  if (!replies[0].error) assert.deepEqual(await a.ok(pub, publishKey), replies[0]);
  assert.equal(a.state.me.wallet, 420);
  const bought = await a.ok({ type: 'buy', kind: 'planta' });
  assert.equal(a.state.me.wallet, 385);
  const move = { type: 'move', id: bought.itemId, x: 5, y: 1, rot: 1, v: 1 };
  assert.match((await a.send(move)).error, /porta/);
  const valid = { ...move, x: 2, y: 3 };
  const race = await Promise.all([a.send(valid), second.send({ ...valid, y: 4 })]);
  assert.equal(race.filter((r) => !r.error).length, 1);
  assert.equal(a.state.place.items.find((i) => i.kind === 'planta').v, 2);
  await second.room.leave();
  active.delete(second.room);
  await a.pc();
  await a.solo('site');
  await a.solo('mapa');
  assert.equal(a.state.me.wallet, 620);
  assert.equal(a.state.me.xp, 60);
  await a.ok({ type: 'expand' });
  assert.equal(a.state.me.wallet, 170);
  assert.equal(a.state.place.w, 8);
  assert.equal(a.state.place.items.find((i) => i.kind === 'planta').x, 4);
  console.log('OK • entrega única, duas abas, compra, concorrência, site, mapa e varanda');

  const visit = { type: 'invite', kind: 'visit', target: v.id, text: 'home' };
  await a.ok(visit);
  const vi = await v.invite('visit');
  await v.ok({ type: 'accept', id: vi });
  assert.equal(v.state.editable, false);
  assert.equal(v.state.place.items.find((i) => i.kind === 'planta').x, 4);
  assert((await v.send({ type: 'buy', kind: 'planta' })).error);
  assert((await v.send({ type: 'accept', id: vi })).error);
  await a.ok({ type: 'revoke', id: vi });
  await until(() => v.state.place.kind === 'lobby', 'Revogação não aplicada');
  const partner = { type: 'invite', kind: 'partner', target: b.id, text: 'Ateliê da Vila' };
  await a.ok(partner);
  await b.ok({ type: 'reject', id: await b.invite('partner') });
  await a.ok(partner);
  await b.ok({ type: 'accept', id: await b.invite('partner') });
  await until(() => a.state.company?.members.length === 2, 'Sociedade não formada');
  assert.equal(b.state.company.cash, 0);
  await a.go('studio');
  await a.pc();
  await a.solo('agenda');
  await a.solo('agenda');
  assert.equal(a.state.company.cash, 220);
  assert.equal(a.state.company.rep, 30);
  const hire = { type: 'hire', kind: 'nina' };
  await a.ok(hire);
  const proposal = () => a.state.company.proposals[0].id;
  const denied = proposal();
  await b.ok({ type: 'deny', id: denied });
  assert((await b.send({ type: 'approve', id: denied })).error);
  await a.ok(hire);
  const approval = { type: 'approve', id: proposal() };
  assert((await a.send(approval)).error);
  const b2 = new Player();
  b2.cookie = b.cookie;
  await b2.join();
  const approved = await Promise.all([b.send(approval), b2.send(approval)]);
  assert.equal(approved.filter((r) => !r.error).length, 1);
  await until(() => a.state.company.cash === 20, 'Contratação não concluída');
  assert.deepEqual(a.state.company.staff, ['nina']);
  await b2.room.leave();
  active.delete(b2.room);
  console.log('OK • visita, revogação, sociedade, duas agendas, aprovação concorrente e Nina');
  await a.pc();
  await a.work('dupla', { target: b.id, staff: 'nina', optIn: true });
  await b.ok({ type: 'accept', id: await b.invite('dupla') });
  await b.pc();
  await b.work('dupla', {}, 1);
  await until(() => a.state.job?.start, 'Relógio não iniciou');
  const activeId = a.state.job.id;
  assert.equal(a.state.job.end - a.state.job.start, 70000);
  await stop();
  await boot();
  await Promise.all([a.join(), b.join(), v.join()]);
  assert.equal(a.state.job.id, activeId);
  assert.equal(Object.keys(b.state.job.choices).length, 2);
  await Promise.all([a.pc(), b.pc()]);
  await until(() => a.state.job?.start, 'Sem trabalho após reinício');
  await wait(Math.max(0, a.state.job.end - a.state.now) / speed + 100);
  const confirm = { type: 'publish', id: activeId };
  const first = randomUUID();
  await a.ok(confirm, first);
  assert((await a.send(confirm)).error);
  assert.equal(a.state.company.cash, 20);
  await b.ok(confirm);
  await until(() => a.state.company.cash === 300, 'Caixa empresarial incorreto');
  assert((await b.send(confirm)).error);
  assert.equal(a.state.company.rep, 65);
  assert.equal(a.state.me.wallet, 530);
  assert.equal(a.state.me.xp, 145);
  assert.equal(b.state.me.wallet, 460);
  assert.equal(b.state.me.xp, 35);
  assert.equal(a.state.posters.length, 1);
  assert.equal(await db.collection('ledger').countDocuments({ source: activeId }), 3);
  await a.ok({ type: 'access', kind: 'open' });
  await v.walk('poster');
  await v.ok({ type: 'travel', id: v.state.posters[0].room });
  assert.equal(v.state.company, undefined);
  assert.equal(v.state.editable, false);
  assert((await v.send({ type: 'hire', kind: 'rui' })).error);
  await a.ok({ type: 'kick', target: v.id });
  await until(() => v.state.place.kind === 'lobby', 'Visitante ainda no estúdio');
  await stop();
  await boot();
  await Promise.all([a.join(), b.join(), v.join()]);
  assert.equal(a.state.company.cash, 300);
  assert.equal(a.state.company.rep, 65);
  assert.equal(a.state.posters.length, 1);
  assert.deepEqual(a.state.company.staff, ['nina']);
  await a.go('home');
  assert.equal(a.state.place.items.find((i) => i.kind === 'planta').x, 4);
  assert.equal(a.state.me.wallet, 530);
  console.log(
    'OK • duas contribuições, dois reinícios, duas publicações, bônus, vitrine, expulsão e persistência',
  );
  await b.ok({ type: 'leave' });
  await a.ok({ type: 'leave' });
  assert.equal(await db.collection('companies').countDocuments({ archived: { $exists: true } }), 1);
  await v.ok({ type: 'found', text: 'Oficina Solo' });
  await v.go('studio');
  await v.pc();
  for (let n = 0; n < 6; n++) await v.solo('agenda');
  await v.ok({ type: 'expand' });
  assert.equal(v.state.company.cash, 60);
  assert.equal(v.state.company.rep, 90);
  await v.pc();
  for (let n = 0; n < 9; n++) await v.solo('feira');
  await v.ok({ type: 'expand' });
  assert.equal(v.state.company.cash, 120);
  assert.equal(v.state.company.rep, 360);
  assert.equal(v.state.company.tier, 3);
  assert.equal(v.state.place.w, 14);
  console.log('OK • arquivamento e rota solo de 6 agendas + 9 feiras até a sede');
  await b.ok({ type: 'mute', target: v.id });
  await b.ok({ type: 'block', target: v.id });
  await b.api('logout');
  active.delete(b.room);
  const other = new Player();
  assert.equal((await other.api('login', b.credentials)).id, b.id);
  await other.join();
  assert(other.state.me.blocked.includes(v.id));
  assert(other.state.me.muted.includes(v.id));
  await other.api('delete');
  active.delete(other.room);
  assert.equal(await db.collection('users').countDocuments({ _id: b.id }), 0);
  console.log('OK • bloqueio e silêncio persistentes, login, revogação e exclusão de conta');
}
try {
  await run();
  await wardrobeFlow();
} finally {
  await stop();
  if (dbName.startsWith('sv_test_')) await db.dropDatabase();
  await mongo.close();
}
