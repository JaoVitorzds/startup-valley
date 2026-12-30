import 'dotenv/config';
import { Room, Server, type Client, type AuthContext } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { MongoClient } from 'mongodb';
import { z } from 'zod';
import { type Actor, type Point, type Action, type Reply, type Place } from '../../packages/shared/index.ts';
import { walkable, seat, route, goal, spawn } from '../../packages/shared/grid.ts';
import { Store, publicPerson, check, describeError } from './db.ts';
import { Game, snapshot, type Live } from './game.ts';
import { Login } from './auth.ts';
import { lookSchema } from './wardrobe.ts';

const env = process.env;
const port = Number(env.PORT ?? 2567);
const origin = env.ORIGIN || env.RENDER_EXTERNAL_URL;
check(
  origin && env.MONGO_URI && env.MONGO_DB && env.SESSION_SECRET && env.SESSION_SECRET.length >= 24,
  'Configure o ambiente do servidor.',
);
const secure = origin.startsWith('https://');
const origins = new Set(origin.split(',').map((s) => new URL(s.trim()).origin));
if (!secure) {
  for (const host of ['127.0.0.1', 'localhost'])
    for (const p of [port, 5173]) origins.add('http://' + host + ':' + p);
}
const client = new MongoClient(env.MONGO_URI, {
  serverSelectionTimeoutMS: 8000,
  maxPoolSize: 16,
  ignoreUndefined: true,
});
const store = new Store(client, env.MONGO_DB);
for (let attempt = 0; ; attempt++) {
  try {
    await store.boot();
    break;
  } catch (error) {
    if (!env.RENDER || attempt >= 16)
      throw new Error('Falha na inicialização MongoDB: ' + (error instanceof Error ? error.name : 'conexão'));
    console.warn('Aguardando banco • tentativa', attempt + 1);
    await new Promise((resolve) => setTimeout(resolve, 2600));
  }
}
const login = new Login(store, env.SESSION_SECRET, origins, secure);
const test = env.NODE_ENV === 'test' && env.MONGO_DB.startsWith('sv_test_') && !secure && !env.RENDER;
const speed = test ? Math.max(1, Math.min(Number(env.SV_TIME_SCALE) || 1, 100)) : 1;
const epoch = test && env.SV_TEST_EPOCH ? Number(env.SV_TEST_EPOCH) : Date.now();
const now = () => epoch + (Date.now() - epoch) * speed;
const online = new Map<string, Motion>();
const game = new Game(store, online, now);
const clients = new Map<Client, { id: string; key: string; until: number }>();
const n = z.number().int().min(0).max(3),
  short = z.string().max(80);
const input = z.strictObject({
  requestId: short.min(1).regex(/^[a-z0-9_.:-]+$/i),
  type: z.enum([
    'walk',
    'travel',
    'chat',
    'wave',
    'coffee',
    'profile',
    'outfit',
    'mute',
    'block',
    'report',
    'kick',
    'access',
    'invite',
    'accept',
    'reject',
    'revoke',
    'found',
    'leave',
    'buy',
    'move',
    'store',
    'expand',
    'hire',
    'fire',
    'approve',
    'deny',
    'take',
    'start',
    'publish',
    'cancel',
    'restore',
  ]),
  id: short.optional(),
  kind: short.optional(),
  target: short.optional(),
  x: z.int().optional(),
  y: z.int().optional(),
  text: z.string().max(180).optional(),
  choice: z.string().max(180).optional(),
  look: lookSchema.optional(),
  rot: n.optional(),
  v: z.int().optional(),
  staff: short.optional(),
  optIn: z.boolean().optional(),
});
type Motion = Live & {
  dir: number;
  anim: Actor['anim'];
  path: Point[];
  step: number;
  at: number;
  using?: string;
  waiting?: { client: Client; key: string; target: string };
  budget: number;
  reset: number;
  talk: number;
  version: number;
  tier: number;
};
function reset(place: Place): Motion {
  const start = spawn(place);
  const crowd = [...online.values()].filter((m) => m.room === place.id);
  const occupied = (pt: Point) => crowd.some((m) => m.pos.x === pt.x && m.pos.y === pt.y);
  let pos = start;
  if (occupied(pos) || place.kind === 'home') {
    const candidates = Array.from({ length: place.w * place.h }, (_, i) => ({
      x: i % place.w,
      y: Math.floor(i / place.w),
    })).filter((p) => !occupied(p) && walkable(place, p));
    // Keep the arrival clear of furniture and place the resident in the first camera frame.
    const focus = place.kind === 'home' ? { x: Math.floor(place.w / 2), y: Math.floor(place.h / 2) } : start;
    const distance = (p: Point) => Math.abs(p.x - focus.x) + Math.abs(p.y - focus.y);
    pos = candidates.sort((a, b) => distance(a) - distance(b)).find((p) => route(place, start, p)) ?? start;
  }
  return {
    room: place.id,
    pos,
    path: [],
    dir: 0,
    anim: 'idle',
    step: 0,
    at: 0,
    budget: 0,
    reset: 0,
    talk: 0,
    version: place.v,
    tier: place.tier,
  };
}
function send(c: Client, key: string, payload: Partial<Reply> = {}) {
  c.send('reply', { requestId: key, ...payload });
}
function stop(m: Motion) {
  if (m.waiting) send(m.waiting.client, m.waiting.key);
  m.waiting = undefined;
  m.using = undefined;
  m.path = [];
  m.step = 0;
  m.anim = 'idle';
}
function emitStates() {
  for (const [id, m] of online) {
    const user = store.users.get(id);
    if (!user || user.suspended) {
      online.delete(id);
      continue;
    }
    const place = store.places.get(user.room);
    if (!place) continue;
    if (m.room !== user.room || place.tier !== m.tier) {
      stop(m);
      online.set(id, reset(place));
    } else if (m.version !== place.v) {
      stop(m);
      m.version = place.v;
      if (!walkable(place, m.pos)) m.pos = spawn(place);
    }
  }
  for (const [c, session] of clients) {
    const m = online.get(session.id);
    if (!m || session.until <= Date.now()) {
      c.leave(4001);
      continue;
    }
    c.send('state', snapshot(store, session.id, m.room, online, now()));
  }
}
login.changed = () => {
  void store
    .serialize(async () => {
      await game.reconcile();
      emitStates();
    })
    .catch(describeError);
};
login.drop = (key) => {
  for (const [c, session] of clients) if (session.key === key) c.leave(4001);
};
function walk(c: Client, m: Motion, a: Action, key: string) {
  const p = store.places.need(m.room);
  if (p.kind === 'studio' && p.items.some((i) => i.id === a.target && i.kind === 'posto')) {
    const id = clients.get(c)!.id;
    const job = store.jobs.get(store.users.need(id).job);
    const busy = (item: string) =>
      Object.entries(job?.stations ?? {}).some(([owner, it]) => owner !== id && it === item) ||
      [...online.values()].some(
        (other) => other !== m && other.room === p.id && other.using === item && other.anim === 'type',
      );
    if (a.target && busy(a.target)) {
      const next = p.items.find((i) => i.kind === 'posto' && i.x !== null && !busy(i.id));
      check(next, 'Aguarde um posto livre.');
      a.target = next.id;
      c.send('notice', 'Aquele posto está ocupado. Indo ao posto livre.');
    }
  }
  const dest = a.target ? goal(p, m.pos, a.target) : { x: a.x!, y: a.y! };
  check(dest, 'Não dá para chegar até lá.');
  const path = route(p, m.pos, dest);
  check(path, 'Escolha um ponto livre no chão.');
  stop(m);
  m.path = path;
  if (a.target) m.waiting = { client: c, target: a.target, key };
  else send(c, key);
}
function tick(m: Motion) {
  const next = m.path[0];
  if (next) {
    if (!m.step) m.dir = next.x > m.pos.x ? 0 : next.y > m.pos.y ? 1 : next.x < m.pos.x ? 2 : 3;
    m.anim = 'walk';
    m.step += test && env.SV_FAST_WALK === '1' ? 1 : 0.25;
    if (m.step >= 1) {
      m.pos = m.path.shift()!;
      m.step = 0;
    }
    if (m.path.length) return;
  }
  if (m.waiting) {
    const { client, key, target } = m.waiting;
    const p = store.places.need(m.room);
    const g = goal(p, m.pos, target);
    m.waiting = undefined;
    if (!g || g.x !== m.pos.x || g.y !== m.pos.y) {
      send(client, key, { error: 'O destino mudou.' });
      return;
    }
    m.using = target;
    m.dir = ['bar', 'lift', 'board'].includes(target) ? 3 : target === 'desk' ? 2 : 0;
    if (seat(p, target)) {
      m.anim = 'sit';
      m.dir = target === 'right' ? 1 : 0;
    } else if (p.items.some((t) => t.id === target && t.kind === 'posto')) {
      m.anim = 'type';
      m.at = Date.now() + 2000;
      m.dir = 3;
    } else m.anim = 'idle';
    send(client, key, { use: target });
  } else if (m.anim === 'walk' || (m.anim !== 'sit' && Date.now() > m.at)) m.anim = 'idle';
}
let seq = 0;
const frame = setInterval(() => {
  const rooms = new Map<string, Actor[]>();
  seq++;
  for (const [id, m] of online) {
    const user = store.users.get(id),
      p = store.places.get(m.room);
    if (!p || !user) continue;
    tick(m);
    const dest = m.path[0] ?? m.pos;
    const pos =
      m.anim === 'sit' && m.using
        ? (seat(p, m.using) ?? m.pos)
        : { x: m.pos.x + (dest.x - m.pos.x) * m.step, y: m.pos.y + (dest.y - m.pos.y) * m.step };
    const group = rooms.get(m.room) ?? [];
    group.push({
      ...publicPerson(user),
      ...pos,
      anim: m.anim,
      dir: m.dir,
      seq,
      ...(m.using ? { using: m.using } : {}),
    });
    rooms.set(m.room, group);
  }
  for (const [c, { id }] of clients) {
    const m = online.get(id);
    if (m) c.send('frame', rooms.get(m.room) ?? []);
  }
}, 100);
function say(id: string, text: string) {
  const sender = store.users.need(id);
  for (const [c, s] of clients) {
    const other = store.users.get(s.id);
    if (
      other &&
      sender.room === other.room &&
      !other.muted.includes(id) &&
      !other.blocked.includes(id) &&
      !sender.blocked.includes(other.id)
    ) {
      c.send('chat', { id, name: sender.name, text, at: now() });
    }
  }
}
async function act(c: Client, data: unknown) {
  const parsed = input.safeParse(data);
  if (!parsed.success) {
    send(
      c,
      typeof (data as Action & { requestId?: string })?.requestId === 'string'
        ? (data as { requestId: string }).requestId.slice(0, 80)
        : '',
      { error: 'Pedido inválido.' },
    );
    return;
  }
  const { requestId: key, ...a } = parsed.data;
  try {
    const session = clients.get(c);
    check(session && session.until > Date.now(), 'Sessão expirada.');
    const id = session.id,
      m = online.get(id);
    check(m, 'Entre novamente.');
    if (Date.now() >= m.reset) {
      m.budget = 0;
      m.reset = Date.now() + 1000;
    }
    m.budget += a.type === 'walk' ? 1 : 2;
    check(m.budget <= 25, 'Aguarde um instante.');
    if (a.type === 'walk') {
      walk(c, m, a, key);
      return;
    }
    if (a.type === 'chat' || a.type === 'coffee') {
      check(m.talk < Date.now(), 'Aguarde um instante antes de falar.');
      let text = a.text?.trim().replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ');
      if (a.type === 'coffee') {
        const person = store.users.need(a.target);
        check(
          person.id !== id && person.room === m.room && !person.blocked.includes(id),
          'Escolha alguém aqui na sala.',
        );
        text = 'Um cafezinho para ' + person.name + '!';
      }
      check(text?.trim(), 'Escreva uma mensagem.');
      m.talk = Date.now() + 650;
      say(id, text!);
      send(c, key);
      return;
    }
    if (a.type === 'wave') {
      m.anim = 'wave';
      m.at = Date.now() + 1350;
      send(c, key);
      return;
    }
    await store.serialize(async () => {
      check(clients.has(c) && session.until > Date.now(), 'Sessão expirada.');
      const before = store.jobs.get(store.users.need(id).job);
      const result = await game.act(id, key, a);
      await game.reconcile();
      if (before && a.type === 'publish' && !store.jobs.get(before.id)) {
        for (const user of before.people) {
          const motion = online.get(user);
          if (motion) {
            motion.anim = 'cheer';
            motion.at = Date.now() + 1400;
          }
        }
      }
      emitStates();
      c.send('reply', result);
    });
  } catch (e) {
    send(c, key, { error: describeError(e) });
  }
}
class Valley extends Room {
  onCreate() {
    this.onMessage('act', (c, data) => act(c, data));
  }
  async onAuth(_c: Client, _options: unknown, ctx: AuthContext) {
    if (!origins.has(ctx.headers.get('origin') ?? '')) return false;
    const session = await login.lookup(ctx.headers.get('cookie'));
    if (!session || !store.users.get(session.user) || store.users.need(session.user).suspended) return false;
    return { id: session.user, key: session._id, until: session.purgeAt.getTime() };
  }
  async onJoin(c: Client) {
    await store.serialize(async () => {
      const { id, key, until } = c.auth as { id: string; key: string; until: number };
      check(await login.sessions.findOne({ _id: key }), 'Sessão encerrada.');
      const old = store.users.need(id).room;
      await game.reconcile(id);
      const room = store.users.need(id).room;
      clients.set(c, { id, key, until });
      if (!online.has(id)) online.set(id, reset(store.places.need(room)));
      emitStates();
      if (old !== room) c.send('notice', 'Seu acesso mudou ou a sala lotou. Voltamos ao térreo.');
    });
  }
  onLeave(c: Client) {
    const session = clients.get(c);
    if (!session) return;
    clients.delete(c);
    if (![...clients.values()].some((s) => s.id === session.id)) online.delete(session.id);
    emitStates();
  }
}
const sweep = setInterval(() => {
  void store
    .serialize(async () => {
      if (await game.reconcile()) emitStates();
      for (const [c, session] of clients) if (session.until < Date.now()) c.leave(4001);
    })
    .catch(describeError);
}, 5000);
const server = new Server({
  transport: new WebSocketTransport({
    maxPayload: 4096,
    perMessageDeflate: false,
    beforeUpgrade: (_r, ctx) => {
      if (!origins.has(ctx.headers.get('origin') ?? ''))
        return new Response('Origem inválida', { status: 403 });
    },
  }),
  greet: false,
  express: (app) => login.mount(app),
});
server.define('valley', Valley);
server.onShutdown(async () => {
  clearInterval(frame);
  clearInterval(sweep);
  await client.close();
});
await server.listen(port, env.HOST ?? (env.RENDER ? '0.0.0.0' : '127.0.0.1'));
console.log('Startup Valley • servidor pronto na porta ' + port);
