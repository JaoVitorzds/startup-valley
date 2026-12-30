import { randomBytes, createHmac } from 'node:crypto';
import { parseCookie, stringifySetCookie } from 'cookie';
import express, { type Application, type Request, type Response } from 'express';
import { compare, hash } from 'bcryptjs';
import { MongoServerError } from 'mongodb';
import { z } from 'zod';
import { economy } from '../../packages/shared/index.ts';
import { defaultLook } from '../../packages/content/wardrobe.ts';
import { Store, Changeset, uid, day, makePlace, check, describeError } from './db.ts';
import { leave, cancel, clean } from './game.ts';
import { equip, lookSchema } from './wardrobe.ts';

type Session = { _id: string; user: string; purgeAt: Date };
type Credentials = { _id: string; login: string; hash: string };
const form = z.object({
  login: z
    .string()
    .regex(/^[a-z0-9._-]{3,32}$/i)
    .transform((s) => s.toLowerCase()),
  password: z
    .string()
    .min(8)
    .max(64)
    .refine((s) => Buffer.byteLength(s) <= 72),
});
const creator = z.strictObject({
  name: z.string(),
  look: lookSchema,
  login: form.shape.login.optional(),
  password: form.shape.password.optional(),
});
const emptyGuest = z.strictObject({});
const lifetime = 30 * day;

export class Login {
  readonly sessions;
  readonly credentials;
  changed = () => {};
  drop = (_key: string) => {};
  requests = new Map<string, { n: number; until: number }>();
  constructor(
    readonly s: Store,
    readonly secret: string,
    readonly origins: Set<string>,
    readonly secure: boolean,
  ) {
    this.sessions = s.db.collection<Session>('sessions');
    this.credentials = s.db.collection<Credentials>('credentials');
  }
  key(token: string) {
    return createHmac('sha256', this.secret).update(token).digest('hex');
  }
  async lookup(cookie?: string | null) {
    const token = parseCookie(cookie ?? '').sv;
    return token ? await this.sessions.findOne({ _id: this.key(token), purgeAt: { $gt: new Date() } }) : null;
  }
  async issue(id: string, res: Response, previous?: Session | null) {
    const token = randomBytes(32).toString('base64url');
    await this.sessions.insertOne({
      _id: this.key(token),
      user: id,
      purgeAt: new Date(Date.now() + lifetime),
    });
    if (previous) {
      await this.sessions.deleteOne({ _id: previous._id });
      this.drop(previous._id);
    }
    this.cookie(res, token);
    res.json({ id });
  }
  cookie(res: Response, value: string) {
    res.setHeader(
      'Set-Cookie',
      stringifySetCookie({
        name: 'sv',
        value,
        httpOnly: true,
        sameSite: 'lax',
        secure: this.secure,
        path: '/',
        maxAge: value ? lifetime / 1000 : 0,
      }),
    );
  }
  async handle(req: Request, res: Response) {
    const mode = req.params.mode;
    const session = await this.lookup(req.headers.cookie);
    const user = this.s.users.get(session?.user);
    if (mode === 'guest') {
      // An empty request resumes a valid session, and supports clients before the avatar editor.
      const legacy = req.body === undefined || emptyGuest.safeParse(req.body).success;
      if (user) {
        check(!user.suspended, 'Conta suspensa.');
        check(legacy, 'Já há uma sessão ativa. Entre para continuar ou saia antes de criar outra conta.');
        res.json({ id: user.id });
        return;
      }
      const startup = creator.safeParse(legacy ? { name: 'Lia', look: defaultLook } : req.body);
      check(
        startup.success,
        'Confira o avatar, o usuário e a senha. A senha deve ter de 8 a 64 caracteres (até 72 bytes).',
      );
      const { login, password } = startup.data;
      check(!!login === !!password, 'Preencha o usuário e a senha para criar a conta.');
      const name = clean(startup.data.name, 18);
      const look = equip(startup.data.look);
      const credentials = login && password ? { login, hash: await hash(password, 11) } : undefined;
      const id = uid(),
        tx = new Changeset(this.s);
      const guest = tx.users.add({
        id,
        name,
        look,
        linked: !!credentials,
        owned: [],
        wallet: 0,
        xp: 0,
        tier: 1,
        history: [],
        blocked: [],
        muted: [],
        room: 'lobby',
      });
      tx.places.add(makePlace(id, guest.name));
      tx.transfer('guest/' + id, guest, economy.initial.wallet, economy.initial.xp, 'Boas-vindas');
      // A login collision must not leave an orphan apartment, wallet or session.
      const token = randomBytes(32).toString('base64url');
      await tx.commit(async (dbs) => {
        if (credentials) {
          await this.credentials.insertOne({ _id: id, ...credentials }, { session: dbs });
        }
        await this.sessions.insertOne(
          { _id: this.key(token), user: id, purgeAt: new Date(Date.now() + lifetime) },
          { session: dbs },
        );
      });
      this.cookie(res, token);
      res.json({ id });
      return;
    }
    if (mode === 'login' || mode === 'link') {
      const result = form.safeParse(req.body);
      check(result.success, 'Usuário de 3 a 32 caracteres e senha de 8 a 64 caracteres (até 72 bytes).');
      const { login, password } = result.data;
      if (mode === 'login') {
        const registered = await this.credentials.findOne({ login });
        check(registered && (await compare(password, registered.hash)), 'Usuário ou senha incorretos.');
        check(!this.s.users.need(registered._id).suspended, 'Conta suspensa.');
        return this.issue(registered._id, res, session);
      }
      const hashed = await hash(password, 11);
      await this.s.serialize(async () => {
        check(session && user && (await this.sessions.findOne({ _id: session._id })), 'Entre primeiro.');
        const tx = new Changeset(this.s);
        const u = tx.users.edit(user.id);
        check(!u.linked, 'Esta conta já está vinculada.');
        u.linked = true;
        await tx.commit(async (dbs) => {
          await this.credentials.insertOne({ _id: u.id, login, hash: hashed }, { session: dbs });
        });
        this.changed();
        res.json({ id: u.id });
      });
      return;
    }
    if (mode === 'logout' || mode === 'delete') {
      await this.s.serialize(async () => {
        if (mode === 'delete') {
          check(
            user && session && (await this.sessions.findOne({ _id: session._id })),
            'Entre antes de excluir a conta.',
          );
          const tx = new Changeset(this.s);
          const u = tx.users.edit(user.id);
          if (u.job) cancel(tx, u.job, Date.now());
          if (u.company) leave(tx, u, Date.now(), true);
          for (const t of tx.tickets.all())
            if (t.to === u.id || t.by === u.id) {
              if (t.job && tx.jobs.get(t.job)) cancel(tx, t.job, Date.now());
              tx.tickets.remove(t.id);
            }
          tx.places.remove('home-' + u.id);
          tx.users.remove(u.id);
          await tx.commit(async (dbs) => {
            await this.credentials.deleteOne({ _id: u.id }, { session: dbs });
            await this.sessions.deleteMany({ user: u.id }, { session: dbs });
            await this.s.db.collection('receipts').deleteMany({ user: u.id }, { session: dbs });
          });
          this.changed();
        } else if (session) {
          await this.sessions.deleteOne({ _id: session._id });
          this.drop(session._id);
        }
        this.cookie(res, '');
        res.json({ id: '' });
      });
      return;
    }
    res.status(404).json({ error: 'Rota desconhecida.' });
  }
  mount(app: Application) {
    app.disable('x-powered-by');
    if (process.env.RENDER) app.set('trust proxy', 1);
    app.use((_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
      res.setHeader('Referrer-Policy', 'same-origin');
      next();
    });
    app.get('/health', (_req, res) => {
      res.json({ ok: true });
    });
    app.get('/ready', async (_req, res) => {
      try {
        await this.s.db.command({ ping: 1 }, { timeoutMS: 2400 });
        res.json({ ok: true });
      } catch {
        res.status(503).json({ ok: false });
      }
    });
    app.use('/api', (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      next();
    });
    app.get('/api/me', async (req, res) => {
      const session = await this.lookup(req.headers.cookie);
      if (!session || !this.s.users.get(session.user) || this.s.users.get(session.user)?.suspended)
        res.status(401).json({ error: 'Entre para continuar.' });
      else res.json({ id: session.user });
    });
    app.post('/api/:mode', express.json({ limit: '2kb' }), async (req, res) => {
      if (!this.origins.has(req.headers.origin ?? '')) {
        res.status(403).json({ error: 'Origem inválida.' });
        return;
      }
      const now = Date.now(),
        key = req.ip ?? '';
      if (this.requests.size > 1000)
        for (const [id, r] of this.requests) if (r.until <= now) this.requests.delete(id);
      const rate = this.requests.get(key);
      if (!rate || rate.until <= now) this.requests.set(key, { n: 1, until: now + 60_000 });
      else if (++rate.n > 60) {
        res.status(429).json({ error: 'Muitas tentativas. Aguarde um minuto.' });
        return;
      }
      try {
        await this.handle(req, res);
      } catch (e) {
        if (e instanceof MongoServerError && e.code === 11000 && e.keyPattern?.login) {
          res.status(400).json({ error: 'Esse usuário já está em uso. Escolha outro ou entre na conta.' });
          return;
        }
        res.status(400).json({ error: describeError(e) });
      }
    });
    app.use(express.static('dist', { index: 'index.html' }));
    app.use((_: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
      res.status(400).json({ error: 'Pedido inválido.' });
    });
  }
}
