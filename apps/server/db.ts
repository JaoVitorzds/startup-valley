import { randomUUID } from 'node:crypto';
import { MongoClient, type Db, type ClientSession, type Document } from 'mongodb';
import { defaultLook, normalizeLook } from '../../packages/content/wardrobe.ts';
import {
  economy,
  type Person,
  type Job,
  type Invite,
  type Place,
  type Reply,
  type Proposal,
  type State,
  type Item,
} from '../../packages/shared/index.ts';

export const uid = (): string => randomUUID();
export const day = 86_400_000;
export class Rule extends Error {}
export function check(value: unknown, message: string): asserts value {
  if (!value) throw new Rule(message);
}
export function describeError(e: unknown) {
  if (e instanceof Rule) return e.message;
  if (e && typeof e === 'object' && 'code' in e && e.code === 11000)
    return 'Esse registro já existe. Atualize a sala.';
  console.error(
    'Operação interrompida',
    e instanceof Error ? e.name : 'erro',
    e instanceof Error ? e.stack?.split('\n')[1] : '',
  );
  return 'Não foi possível confirmar. Tente de novo.';
}
export type User = State['me'] & { room: string; company?: string; job?: string; suspended?: boolean };
export type Office = {
  id: string;
  name: string;
  members: string[];
  cash: number;
  rep: number;
  tier: number;
  staff: string[];
  proposals: (Proposal & { version: number })[];
  version: number;
  job?: string;
  history: string[];
  archived?: number;
};
export type Building = Place & { owner: string; kicked: string[]; closed?: boolean };
export type Project = Job & {
  stations?: Record<string, string>;
  company?: string;
  expires: number;
  phase: 'accepted' | 'proposed' | 'working' | 'ready' | 'delivered' | 'cancelled';
  terms: (typeof economy.jobs)[number];
};
export type Ticket = Invite & { used?: boolean; job?: string };
export type Poster = { id: string; room: string; name: string; variant: number; at: number };
type Row = { id: string };
type Stored<T> = T & { _id: string; revision: number };
type Log = Document & { _id: string };
export function publicPerson({ id, name, look }: Person): Person {
  return { id, name, look };
}
export function piece(kind: string, x: number | null = null, y: number | null = null, rot = 0): Item {
  return { id: uid(), kind, x, y, rot, v: 1 };
}
export function lobby(n = 1): Building {
  return {
    id: n === 1 ? 'lobby' : 'lobby-' + n,
    kind: 'lobby',
    name: n === 1 ? 'Salão principal' : 'Salão ' + n,
    tier: 0,
    w: 13,
    h: 13,
    items: [],
    staff: [],
    access: 'open',
    v: 1,
    owner: '',
    kicked: [],
  };
}
export function makePlace(owner: string, name: string, studio = false): Building {
  const [w, h] = studio ? economy.studio[0].size : economy.home[0].size;
  return {
    id: (studio ? 'studio-' : 'home-') + owner,
    kind: studio ? 'studio' : 'home',
    name: studio ? name : 'Apê de ' + name,
    tier: 1,
    w,
    h,
    items: studio
      ? [
          piece('posto', 1, 3),
          piece('posto', 4, 3, 3),
          piece('cafe', 1, 0),
          piece('sofa', 4, 0),
          piece('planta', 6, 0),
        ]
      : [piece('cama', 0, 3, 3), piece('luz', 0, 5), piece('posto', 3, 0)],
    staff: [],
    access: 'private',
    v: 1,
    owner,
    kicked: [],
  };
}

/** Stage copies of touched aggregates only. Failed writes never enter the live projection. */
class Table<T extends Row> {
  rows = new Map<string, T>();
  revisions = new Map<string, number>();
  constructor(
    readonly name: string,
    readonly active: (v: T) => boolean = () => true,
  ) {}
  get(id?: string) {
    return id ? this.rows.get(id) : undefined;
  }
  need(id?: string) {
    const row = this.get(id);
    check(row, 'Registro não encontrado ou expirado.');
    return row;
  }
  all() {
    return this.rows.values();
  }
  put(row: T, rev: number) {
    if (this.active(row)) {
      this.rows.set(row.id, row);
      this.revisions.set(row.id, rev);
    } else {
      this.rows.delete(row.id);
      this.revisions.delete(row.id);
    }
  }
  async load(db: Db, filter: Document = {}) {
    const cursor = db.collection<Log>(this.name).find(filter);
    for await (const { _id, revision, ...row } of cursor) this.put(row as T, revision);
  }
}
class Changes<T extends Row> {
  changed = new Map<string, T>();
  removed = new Set<string>();
  constructor(readonly base: Table<T>) {}
  get(id?: string) {
    return id && !this.removed.has(id) ? (this.changed.get(id) ?? this.base.get(id)) : undefined;
  }
  need(id?: string) {
    const row = this.get(id);
    check(row, 'Registro não encontrado ou expirado.');
    return row;
  }
  edit(id?: string) {
    const row = this.need(id);
    if (!this.changed.has(row.id)) this.changed.set(row.id, structuredClone(row));
    return this.changed.get(row.id)!;
  }
  add(row: T) {
    check(!this.get(row.id), 'Registro já existe.');
    this.changed.set(row.id, row);
    return row;
  }
  remove(id: string) {
    this.changed.delete(id);
    this.removed.add(id);
  }
  *all() {
    for (const row of this.base.all()) if (!this.changed.has(row.id) && !this.removed.has(row.id)) yield row;
    yield* this.changed.values();
  }
  async save(db: Db, session: ClientSession) {
    const c = db.collection<Log>(this.base.name);
    for (const [id, row] of this.changed) {
      const rev = this.base.revisions.get(id) ?? 0;
      const doc: Stored<T> = { ...row, _id: id, revision: rev + 1 };
      if (this.base.name === 'invites' && 'expires' in row)
        Object.assign(doc, { purgeAt: new Date(Number(row.expires)) });
      if (this.base.name === 'posters' && 'at' in row)
        Object.assign(doc, { purgeAt: new Date(Number(row.at) + day * 7) });
      if (!rev) await c.insertOne(doc, { session });
      else
        check(
          (await c.replaceOne({ _id: id, revision: rev }, doc, { session })).matchedCount,
          'Versão desatualizada. Entre novamente.',
        );
    }
    for (const id of this.removed) await c.deleteOne({ _id: id }, { session });
  }
  apply() {
    for (const [id, row] of this.changed) this.base.put(row, (this.base.revisions.get(id) ?? 0) + 1);
    for (const id of this.removed) {
      this.base.rows.delete(id);
      this.base.revisions.delete(id);
    }
  }
}
export class Store {
  users = new Table<User>('users');
  offices = new Table<Office>('companies', (o) => !o.archived);
  places = new Table<Building>('places', (p) => !p.closed);
  jobs = new Table<Project>('projects', (j) => !['delivered', 'cancelled'].includes(j.phase));
  tickets = new Table<Ticket>('invites');
  posters = new Table<Poster>('posters');
  queue = Promise.resolve();
  readonly db: Db;
  constructor(
    readonly client: MongoClient,
    db: string,
  ) {
    this.db = client.db(db);
  }
  serialize<T>(fn: () => Promise<T>) {
    const result = this.queue.then(fn);
    this.queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  async boot() {
    await this.client.connect();
    const db = this.db;
    for (const name of [
      'users',
      'places',
      'companies',
      'projects',
      'invites',
      'posters',
      'receipts',
      'ledger',
      'sessions',
      'credentials',
      'reports',
      'migrations',
      'sanctions',
    ]) {
      if (!(await db.listCollections({ name }).hasNext())) await db.createCollection(name);
    }
    await db
      .collection('companies')
      .createIndex(
        { members: 1 },
        { unique: true, partialFilterExpression: { 'members.0': { $exists: true } } },
      );
    await db
      .collection('places')
      .createIndex(
        { 'items.id': 1 },
        { unique: true, partialFilterExpression: { 'items.0': { $exists: true } } },
      );
    await db.collection('credentials').createIndex({ login: 1 }, { unique: true });
    await db.collection('sessions').createIndex({ user: 1 });
    await db.collection('ledger').createIndex({ source: 1, recipient: 1 }, { unique: true });
    await db.collection('receipts').createIndex({ user: 1, key: 1 }, { unique: true });
    for (const name of ['sessions', 'reports', 'receipts', 'invites', 'posters', 'sanctions'])
      await db.collection(name).createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 });
    await db
      .collection('migrations')
      .updateOne(
        { version: economy.version },
        { $setOnInsert: { at: new Date(), catalog: economy } },
        { upsert: true },
      );
    await this.users.load(db);
    // Upgrade old profiles in memory. The next ordinary write persists the new fields.
    for (const user of this.users.all()) {
      user.look = normalizeLook(user.look ?? defaultLook);
      user.owned ??= [];
    }
    await this.offices.load(db, { archived: { $exists: false } });
    await this.places.load(db, { closed: { $ne: true } });
    await this.jobs.load(db, { phase: { $in: ['accepted', 'proposed', 'working', 'ready'] } });
    await this.tickets.load(db, { expires: { $gt: Date.now() } });
    await this.posters.load(db, { at: { $gt: Date.now() - day * 7 } });
    const tx = new Changeset(this);
    if (!this.places.get('lobby')) tx.places.add(lobby());
    await tx.commit(async (session) => {
      await db.collection('migrations').findOne({ version: economy.version }, { session });
    });
  }
  async receipt(user: string, key: string, payload: string) {
    const found = await this.db
      .collection<{ user: string; key: string; payload: string; reply: Reply }>('receipts')
      .findOne({ user, key });
    check(!found || found.payload === payload, 'Operação já usada para outro pedido.');
    return found?.reply;
  }
}
export class Changeset {
  users: Changes<User>;
  offices: Changes<Office>;
  places: Changes<Building>;
  jobs: Changes<Project>;
  tickets: Changes<Ticket>;
  posters: Changes<Poster>;
  writes: [string, Log][] = [];
  constructor(readonly store: Store) {
    this.users = new Changes(store.users);
    this.offices = new Changes(store.offices);
    this.places = new Changes(store.places);
    this.jobs = new Changes(store.jobs);
    this.tickets = new Changes(store.tickets);
    this.posters = new Changes(store.posters);
  }
  transfer(source: string, account: User | Office, delta: number, points: number, reason: string) {
    if ('cash' in account) account.cash += delta;
    else account.wallet += delta;
    const balance = 'cash' in account ? account.cash : account.wallet;
    if ('cash' in account) account.rep += points;
    else account.xp += points;
    check(Number.isSafeInteger(balance) && balance >= 0, 'Saldo insuficiente.');
    this.writes.push([
      'ledger',
      {
        _id: uid(),
        source,
        recipient: account.id,
        delta,
        points,
        balance,
        reason,
        at: new Date(),
        catalog: economy.version,
      },
    ]);
  }
  async commit(extra?: (session: ClientSession) => Promise<void>) {
    const tables = [this.users, this.offices, this.places, this.jobs, this.tickets, this.posters];
    await this.store.client.withSession((s) =>
      s.withTransaction(
        async () => {
          for (const table of tables) await table.save(this.store.db, s);
          for (const [name, doc] of this.writes)
            await this.store.db.collection<Log>(name).insertOne(doc, { session: s });
          if (extra) await extra(s);
        },
        { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
      ),
    );
    for (const table of tables) table.apply();
  }
}
