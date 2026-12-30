import {
  economy,
  type Action,
  type Reply,
  type Point,
  type Job,
  type State,
  type Invite,
} from '../../packages/shared/index.ts';
import { goal, invalid, expandedItem } from '../../packages/shared/grid.ts';
import { correct } from '../../packages/content/jobs.ts';
import { equip, purchase } from './wardrobe.ts';
import {
  Store,
  Changeset,
  type User,
  type Office,
  type Building,
  type Project,
  type Ticket,
  publicPerson,
  check,
  Rule,
  uid,
  day,
  piece,
  makePlace,
  lobby,
} from './db.ts';

export type Live = { pos: Point; room: string; using?: string };
export type Online = Map<string, Live>;
export const count = (online: Online, id: string, except?: string) =>
  [...online].filter(([user, p]) => p.room === id && user !== except).length;
export function owns(p: Building, u: User) {
  return p.kind === 'home' ? p.owner === u.id : p.kind === 'studio' && p.owner === u.company;
}
function blocked(a: User, b: User) {
  return a.blocked.includes(b.id) || b.blocked.includes(a.id);
}
export function allowed(
  store: Store | Changeset,
  p: Building | undefined,
  u: User,
  now: number,
): p is Building {
  if (!p || p.closed) return false;
  if (owns(p, u) || p.kind === 'lobby') return true;
  if (p.kicked.includes(u.id)) return false;
  const hosts = p.kind === 'home' ? [p.owner] : (store.offices.get(p.owner)?.members ?? []);
  if (hosts.some((id) => blocked(store.users.need(id), u))) return false;
  if (p.access === 'open') return true;
  for (const t of store.tickets.all())
    if (t.to === u.id && t.room === p.id && t.used && t.expires > now && t.kind !== 'partner') return true;
  return false;
}
function visibleJob(j?: Project): Job | undefined {
  if (!j) return;
  const { id, kind, variant, people, choices, published, start, end, staff, optIn } = j;
  return { id, kind, variant, people, choices, published, start, end, staff, optIn };
}
function ticket({ id, by, name, to, kind, room, label, expires, used }: Ticket): Invite {
  return { id, by, name, to, kind, room, label: used ? 'Em visita · ' + label : label, expires };
}
export function snapshot(s: Store, id: string, room: string, online: Online, now: number): State {
  const u = s.users.need(id),
    co = s.offices.get(u.company);
  const { wallet, linked, xp, tier, menu, muted, blocked, history } = u;
  const p = s.places.need(room),
    editable = owns(p, u);
  const { kind, name, w, h, access, v, staff } = p;
  const invites: Invite[] = [],
    outgoing: Invite[] = [];
  for (const t of s.tickets.all()) {
    if (t.expires <= now) continue;
    if (t.to === id && !t.used) invites.push(ticket(t));
    if (t.by === id) outgoing.push(ticket(t));
  }
  const directory: State['directory'] = [];
  for (const dest of s.places.all()) {
    if (dest.access === 'open' && allowed(s, dest, u, now))
      directory.push({ id: dest.id, name: dest.name, count: count(online, dest.id) });
  }
  const posters = [...s.posters.all()]
    .filter((t) => t.at > now - 7 * day && s.places.get(t.room))
    .sort((a, b) => b.at - a.at)
    .slice(0, 8)
    .map(({ name, room, variant }) => ({ name, room, variant }));
  return {
    me: { ...publicPerson(u), wallet, linked, owned: u.owned, xp, tier, menu, muted, blocked, history },
    place: {
      id: p.id,
      kind,
      name,
      tier: p.tier,
      w,
      h,
      items: editable ? p.items : p.items.filter((i) => i.x !== null),
      staff,
      access,
      v,
    },
    editable,
    company: co
      ? {
          id: co.id,
          name: co.name,
          cash: co.cash,
          rep: co.rep,
          tier: co.tier,
          members: co.members.map((k) => publicPerson(s.users.need(k))),
          staff: co.staff,
          proposals: co.proposals.filter((q) => q.expires > now),
          job: visibleJob(s.jobs.get(co.job)),
          history: co.history,
        }
      : undefined,
    job: visibleJob(s.jobs.get(u.job)),
    invites,
    outgoing,
    directory,
    posters,
    now,
  };
}
export function clean(text: string | undefined, max: number) {
  const name = text?.trim().normalize('NFC');
  check(
    name && name.length >= 2 && name.length <= max && /^[\p{L}\p{M}\p{N} ._&'’-]+$/u.test(name),
    'Use de 2 a ' + max + ' letras ou números.',
  );
  return name;
}
function history(owner: Office | User, text: string, now: number) {
  owner.history.unshift(new Date(now).toISOString().slice(0, 10) + ' · ' + text);
  if (owner.history.length > 64) owner.history.length = 64;
}
function updated(c: Office) {
  c.version++;
  c.proposals = [];
}
export function cancel(tx: Changeset, id: string, now: number) {
  const j = tx.jobs.edit(id);
  j.phase = 'cancelled';
  j.expires = now;
  for (const pid of j.people) if (tx.users.get(pid)?.job === j.id) delete tx.users.edit(pid).job;
  if (j.company && tx.offices.get(j.company)?.job === j.id) delete tx.offices.edit(j.company).job;
  for (const t of tx.tickets.all()) if (t.job === id) tx.tickets.remove(t.id);
}
export function leave(tx: Changeset, u: User, now: number, deleting = false) {
  const c = tx.offices.edit(u.company);
  check(c.members.includes(u.id), 'Você não faz parte da equipe.');
  if (c.job && deleting) cancel(tx, c.job, now);
  check(!c.job, 'Encerre ou cancele o projeto antes de sair.');
  delete u.company;
  c.members = c.members.filter((id) => id !== u.id);
  updated(c);
  const office = tx.places.edit('studio-' + c.id);
  office.access = 'private';
  office.kicked = [];
  for (const t of tx.tickets.all())
    if (t.room === office.id || (t.by === u.id && t.kind === 'partner')) tx.tickets.remove(t.id);
  if (!c.members.length) {
    c.archived = now;
    office.closed = true;
  } else history(c, 'Saída de um sócio', now);
  if (u.room === office.id) u.room = 'lobby';
}
function found(tx: Changeset, u: User, name: string, now: number) {
  check(!u.company, 'Você já faz parte de uma empresa.');
  const c = tx.offices.add({
    id: uid(),
    name,
    cash: 0,
    rep: 0,
    staff: [],
    tier: 1,
    history: [],
    members: [u.id],
    proposals: [],
    version: 1,
  });
  u.company = c.id;
  tx.places.add(makePlace(c.id, name, true));
  history(c, 'Fundação de ' + name, now);
  return c;
}
function cost(a: Action, p: Building, c?: Office) {
  switch (a.type) {
    case 'buy': {
      const item = economy.items.find((i) => i[0] === a.kind);
      check(item, 'Móvel não encontrado.');
      check(p.items.length < 150, 'Limite de 150 peças por sala.');
      return item[2];
    }
    case 'hire':
    case 'fire': {
      const npc = economy.staff.find((i) => i.id === a.kind);
      check(npc && c, 'Funcionário indisponível.');
      check(!c.job, 'Finalize o projeto antes de mudar a equipe.');
      if (a.type === 'fire') {
        check(c.staff.includes(npc.id), 'Pessoa fora da equipe.');
        return 0;
      }
      check(
        !c.staff.includes(npc.id) && c.staff.length < economy.studio[c.tier - 1].staffSlots,
        'Sem vaga disponível ou pessoa já contratada.',
      );
      return npc.fee;
    }
    case 'expand': {
      const tier = c ? economy.studio[p.tier] : economy.home[p.tier];
      check(tier, 'Você já chegou ao nível máximo.');
      return tier.cost;
    }
    default:
      throw new Rule('Operação inválida.');
  }
}
function spend(
  tx: Changeset,
  me: User,
  place: Building,
  a: Action,
  source: string,
  now: number,
  approval?: string,
) {
  const p = tx.places.edit(place.id);
  check(owns(p, me), 'Só quem administra a sala pode gastar aqui.');
  const c = p.kind === 'studio' ? tx.offices.edit(p.owner) : undefined;
  const value = cost(a, p, c);
  check(value <= (c ? c.cash : me.wallet), 'Saldo insuficiente.');
  if (a.type === 'expand') {
    if (c) check(c.rep >= economy.studio[p.tier].rep, 'Falta reputação.');
    else check(me.xp >= economy.home[p.tier].xp, 'Falta experiência.');
  }
  if (c && c.members.length === 2 && !approval) {
    c.proposals = c.proposals.filter((t) => t.expires > now);
    check(c.proposals.length < 8, 'Decidam as propostas em aberto primeiro.');
    check(
      !c.proposals.some((q) => q.op.type === a.type && q.op.kind === a.kind),
      'Já existe uma proposta igual.',
    );
    c.proposals.push({
      id: uid(),
      by: me.id,
      cost: value,
      version: c.version,
      expires: now + day,
      op: { type: a.type, kind: a.kind },
    });
    return { message: 'Proposta enviada. Seu sócio precisa aprovar.' };
  }
  tx.transfer(source, c ?? me, -value, 0, a.type);
  let message = '',
    itemId: string | undefined;
  if (a.type === 'buy') {
    const item = piece(a.kind!);
    p.items.push(item);
    itemId = item.id;
    message = 'Compra confirmada. O móvel está na mochila.';
  } else if (a.type === 'expand') {
    const [w, h] = (c ? economy.studio : economy.home)[p.tier].size;
    const positioned = p.items.filter((i) => i.x !== null).map((i) => expandedItem(i, p, w, h));
    p.w = w;
    p.h = h;
    p.tier++;
    if (c) c.tier = p.tier;
    else me.tier = p.tier;
    let lost = 0;

    p.items = p.items.filter((i) => i.x === null);
    for (const item of positioned) {
      if (invalid(p, item)) {
        p.items.push({ ...item, x: null, y: null });
        lost++;
      } else p.items.push(item);
    }
    message =
      lost === 0
        ? 'Ampliação concluída! Seus móveis estão no lugar.'
        : lost === 1
          ? 'Uma peça foi guardada para liberar a passagem.'
          : lost + ' peças foram guardadas para liberar a passagem.';
  } else if (c) {
    if (a.type === 'hire') c.staff.push(a.kind!);
    else c.staff = c.staff.filter((id) => id !== a.kind);
    p.staff = c.staff.slice();
    message = a.type === 'hire' ? 'Boas-vindas à equipe!' : 'Dispensa confirmada.';
  }
  p.v++;
  if (c) {
    updated(c);
    history(c, message + ' ' + (a.kind ?? '') + ' · −' + value + ' VC', now);
  }
  return { message, itemId };
}

export class Game {
  constructor(
    readonly s: Store,
    readonly online: Online,
    readonly now = Date.now,
  ) {}
  async reconcile(id?: string) {
    const now = this.now(),
      tx = new Changeset(this.s);
    let dirty = false;
    for (const j of this.s.jobs.all()) {
      if (j.expires <= now) {
        cancel(tx, j.id, now);
        dirty = true;
      } else if (j.phase === 'working' && j.end <= now) {
        tx.jobs.edit(j.id).phase = 'ready';
        dirty = true;
      }
    }
    for (const co of this.s.offices.all())
      if (co.proposals.some((q) => q.expires <= now)) {
        tx.offices.edit(co.id).proposals = co.proposals.filter((q) => q.expires > now);
        dirty = true;
      }
    for (const t of this.s.tickets.all())
      if (t.expires <= now) {
        if (t.job && tx.jobs.get(t.job)) cancel(tx, t.job, now);
        tx.tickets.remove(t.id);
        dirty = true;
      }
    for (const p of this.s.posters.all())
      if (p.at <= now - day * 7) {
        tx.posters.remove(p.id);
        dirty = true;
      }
    for (const [pid] of this.online) {
      const u = tx.users.get(pid);
      if (!u) continue;
      const live = this.online.get(pid);
      const room = tx.places.get(u.room);
      if (!allowed(tx, room, u, now) || (count(this.online, u.room, u.id) >= 20 && live?.room !== u.room)) {
        tx.users.edit(pid).room = this.space(tx, u.id);
        dirty = true;
      }
    }
    if (id) {
      const user = tx.users.need(id);
      if (!allowed(tx, tx.places.get(user.room), user, now) || count(this.online, user.room, id) >= 20) {
        tx.users.edit(id).room = this.space(tx, id);
        dirty = true;
      }
    }
    if (dirty) await tx.commit();
    return dirty;
  }
  space(tx: Changeset, id: string) {
    let n = 1;
    for (const p of tx.places.all())
      if (p.kind === 'lobby') {
        if (count(this.online, p.id, id) < 20) return p.id;
        n++;
      }
    return tx.places.add(lobby(n)).id;
  }
  async act(id: string, key: string, a: Action): Promise<Reply> {
    const payload = JSON.stringify(a);
    const prev = await this.s.receipt(id, key, payload);
    if (prev) return prev;
    const now = this.now(),
      tx = new Changeset(this.s),
      me = tx.users.edit(id),
      p = tx.places.need(me.room);
    const live = this.online.get(id);
    check(
      !me.suspended && live && live.room === p.id && allowed(tx, p, me, now),
      'Acesso expirado. Entre novamente.',
    );
    const near = (target: string) => {
      const pt = goal(p, live.pos, target);
      return !!pt && pt.x === live.pos.x && pt.y === live.pos.y;
    };
    const reply: Reply = { requestId: key };
    const target = () => {
      const u = tx.users.need(a.target);
      check(u.id !== me.id, 'Escolha outra pessoa.');
      return u;
    };
    const go = (dest: Building) => {
      check(allowed(tx, dest, me, now), 'Essa sala é privada ou seu convite expirou.');
      check(count(this.online, dest.id, id) < 20, 'A sala está lotada.');
      me.room = dest.id;
    };
    const invite = (person: User, kind: Invite['kind'], room: string, label: string, job?: string) => {
      check(!blocked(person, me), 'Convite indisponível.');
      const mine = [...tx.tickets.all()].filter((t) => t.by === id && t.expires > now);
      check(mine.length < 15, 'Limite de convites em aberto.');
      check(
        !mine.some((t) => t.to === person.id && t.kind === kind && t.room === room),
        'Convite já enviado.',
      );
      const t = tx.tickets.add({
        id: uid(),
        kind,
        room,
        by: id,
        to: person.id,
        name: me.name,
        label,
        job,
        expires: now + (kind === 'partner' ? day : 1_800_000),
      });
      return t;
    };
    const source = id + '/' + key;
    switch (a.type) {
      case 'profile':
        me.name = clean(a.text, 18);
        if (a.look) me.look = equip(a.look, me.owned);
        tx.places.edit('home-' + id).name = 'Apê de ' + me.name;
        break;
      case 'outfit':
        purchase(tx, me, a.kind);
        reply.message = 'Peça adicionada ao guarda-roupa.';
        break;
      case 'travel': {
        const dest = a.id === 'home' ? 'home-' + id : a.id === 'studio' ? 'studio-' + me.company : a.id;
        if (dest !== 'lobby' && !near('lift')) {
          const viaPoster =
            p.kind === 'lobby' && near('poster') && [...tx.posters.all()].some((t) => t.room === dest);
          check(viaPoster, 'Caminhe até o elevador.');
        }
        go(tx.places.need(dest));
        break;
      }
      case 'report': {
        const t = target();
        check(t.room === p.id, 'Essa pessoa já saiu da sala.');
        tx.writes.push([
          'reports',
          {
            _id: uid(),
            by: id,
            target: t.id,
            room: p.id,
            reason: a.text?.trim().slice(0, 180),
            at: new Date(now),
            purgeAt: new Date(now + 30 * day),
          },
        ]);
        reply.message = 'Denúncia registrada.';
        break;
      }
      case 'mute':
      case 'block': {
        const t = target();
        const list = a.type === 'mute' ? me.muted : me.blocked;
        if (list.includes(t.id)) list.splice(list.indexOf(t.id), 1);
        else {
          check(list.length < 100, 'Sua lista está cheia.');
          list.push(t.id);
          if (a.type === 'block')
            for (const q of tx.tickets.all())
              if (((q.to === id && q.by === t.id) || (q.by === id && q.to === t.id)) && q.kind !== 'dupla')
                tx.tickets.remove(q.id);
        }
        break;
      }
      case 'kick':
      case 'access': {
        check(owns(p, me), 'Você não administra esta sala.');
        const b = tx.places.edit(p.id);
        if (a.type === 'kick') {
          const t = target();
          check(!owns(p, t) && t.room === p.id, 'Só é possível retirar visitantes.');
          b.kicked = [t.id, ...b.kicked].slice(0, 100);
          tx.users.edit(t.id).room = this.space(tx, t.id);
        } else {
          check(a.kind === 'open' || a.kind === 'private' || a.kind === 'invite', 'Escolha a visibilidade.');
          b.access = a.kind;
        }
        for (const q of tx.tickets.all())
          if (
            q.room === p.id &&
            q.kind === 'visit' &&
            (a.type === 'kick' ? q.to === a.target : b.access === 'private')
          )
            tx.tickets.remove(q.id);
        break;
      }
      case 'invite': {
        const t = target();
        if (a.kind === 'visit') {
          const dest = tx.places.need(
            a.text === 'studio' || (a.text !== 'home' && p.kind === 'studio' && owns(p, me))
              ? 'studio-' + me.company
              : 'home-' + id,
          );
          check(!owns(dest, t), 'Essa pessoa já tem acesso.');
          invite(t, 'visit', dest.id, dest.name);
        } else {
          check(a.kind === 'partner', 'Convite inválido.');
          check(me.linked && t.linked, 'Ambas as pessoas precisam vincular a conta.');
          const c = tx.offices.get(me.company);
          check(!t.company && (!c || c.members.length === 1), 'Uma das pessoas já tem sócio.');
          invite(t, 'partner', c ? 'studio-' + c.id : '', c?.name ?? clean(a.text, 28));
        }
        reply.message = 'Convite enviado.';
        break;
      }
      case 'reject':
      case 'revoke':
      case 'accept': {
        const t = tx.tickets.edit(a.id);
        check(
          t.expires > now && (a.type === 'revoke' ? t.by === id : t.to === id && !t.used),
          'Convite inválido ou expirado.',
        );
        if (a.type !== 'accept') {
          if (t.kind === 'dupla' && t.job) cancel(tx, t.job, now);
          tx.tickets.remove(t.id);
          reply.message = a.type === 'reject' ? 'Convite recusado.' : 'Convite revogado.';
          break;
        }
        const by = tx.users.edit(t.by);
        check(!blocked(by, me), 'Convite indisponível.');
        if (t.kind === 'partner') {
          check(me.linked && by.linked && !me.company, 'Você precisa de uma conta vinculada e sem empresa.');
          check(t.room ? t.room === 'studio-' + by.company : !by.company, 'A empresa mudou desde o convite.');
          const c = by.company ? tx.offices.edit(by.company) : found(tx, by, t.label, now);
          check(c.members.length === 1, 'A empresa já tem dois sócios.');
          c.members.push(id);
          me.company = c.id;
          updated(c);
          for (const other of tx.tickets.all())
            if (other.kind === 'partner' && [other.to, other.by].some((k) => c.members.includes(k)))
              tx.tickets.remove(other.id);
          history(c, 'Nova sociedade', now);
          reply.message = 'Sociedade confirmada!';
        } else {
          if (t.kind === 'dupla') {
            const j = tx.jobs.edit(t.job);
            check(
              !me.job && j.phase === 'proposed' && j.people[1] === id,
              'Você já tem um projeto ou ele não está mais disponível.',
            );
            me.job = j.id;
            j.phase = 'accepted';
          }
          const dest = tx.places.edit(t.room);
          dest.kicked = dest.kicked.filter((k) => k !== id);
          t.used = true;
          go(dest);
        }
        break;
      }
      case 'found':
        found(tx, me, clean(a.text, 28), now);
        reply.message = 'Empresa criada!';
        break;
      case 'leave':
        leave(tx, me, now);
        break;
      case 'buy':
      case 'hire':
      case 'fire':
      case 'expand':
        Object.assign(reply, spend(tx, me, p, a, source, now));
        break;
      case 'approve':
      case 'deny': {
        const c = tx.offices.edit(me.company);
        const t = c.proposals.find((q) => q.id === a.id);
        check(
          t &&
            t.version === c.version &&
            t.expires > now &&
            c.members.length === 2 &&
            c.members.includes(t.by),
          'Proposta vencida ou já decidida.',
        );
        if (a.type === 'deny') {
          c.proposals = c.proposals.filter((q) => q.id !== t.id);
          reply.message = 'Proposta recusada.';
          break;
        }
        check(t.by !== id, 'A outra pessoa precisa aprovar.');
        const dest = tx.places.need('studio-' + c.id);
        check(cost(t.op, dest, c) === t.cost, 'O preço mudou.');
        Object.assign(reply, spend(tx, me, dest, t.op, source, now, t.id));
        break;
      }
      case 'restore':
      case 'move':
      case 'store': {
        check(owns(p, me), 'Só quem administra a sala pode decorar.');
        const b = tx.places.edit(p.id);
        const obj =
          a.type === 'restore'
            ? b.items.find((i) => i.kind === 'posto' && i.x === null)
            : b.items.find((i) => i.id === a.id);
        check(obj, 'Móvel indisponível nesta sala.');
        check(a.type === 'restore' || obj.v === a.v, 'Esse móvel já mudou. Tente de novo.');
        if (a.type === 'store') {
          check(obj.x !== null, 'O móvel já está na mochila.');
          if (obj.kind === 'posto') {
            const active = p.kind === 'studio' ? tx.offices.need(p.owner).job : me.job;
            const job = tx.jobs.get(active);
            check(
              !Object.values(job?.stations ?? {}).includes(obj.id),
              'Este posto está reservado até o fim do trabalho.',
            );
            if (job && (job.kind !== 'menu' || job.start))
              check(
                b.items.filter((i) => i.kind === 'posto' && i.x !== null).length > (job?.terms.players ?? 1),
                'Finalize o projeto antes de guardar o posto.',
              );
          }
          obj.x = obj.y = null;
        } else {
          const next = { ...obj };
          if (a.type === 'restore') {
            const free = Array.from({ length: b.w * b.h }, (_, k) => ({
              x: k % b.w,
              y: Math.floor(k / b.w),
            })).find((pos) => !invalid(b, { ...next, ...pos }));
            check(free, 'Libere um espaço de 2 × 2 para o posto.');
            Object.assign(next, free);
          } else {
            check(a.x !== undefined && a.y !== undefined && a.rot !== undefined, 'Escolha uma posição.');
            Object.assign(next, { x: a.x, y: a.y, rot: a.rot });
          }
          const reason = invalid(b, next);
          check(!reason, reason);
          Object.assign(obj, next);
        }
        obj.v++;
        b.v++;
        break;
      }
      case 'take':
      case 'start':
      case 'publish':
      case 'cancel':
        Object.assign(reply, contract({ tx, me, p, a, near, using: live.using, now, invite }));
        break;
      default:
        throw new Rule('Ação inválida.');
    }
    tx.writes.push([
      'receipts',
      { _id: uid(), user: id, key, payload, reply, purgeAt: new Date(now + 7 * day) },
    ]);
    await tx.commit();
    return reply;
  }
}

type ContractContext = {
  tx: Changeset;
  using?: string;
  me: User;
  p: Building;
  a: Action;
  near: (target: string) => boolean;
  now: number;
  invite: (person: User, kind: Invite['kind'], room: string, label: string, job?: string) => Ticket;
};
function contract({ tx, me, p, a, near, using, now, invite }: ContractContext) {
  const id = me.id;
  if (a.type === 'cancel') {
    const j = tx.jobs.need(a.id);
    check(
      (j.people.includes(id) && me.job === j.id) ||
        (j.company && j.company === me.company && now >= j.expires - day + 300_000),
      'Só participantes podem cancelar nos primeiros cinco minutos.',
    );
    cancel(tx, j.id, now);
    return { message: 'Projeto cancelado, sem cobrança nem pagamento.' };
  }
  const current = tx.jobs.get(me.job);
  if (a.type === 'take' || (a.type === 'start' && !current)) {
    const base = economy.jobs.find((t) => t.id === a.kind);
    check(base && !current, 'Projeto inválido ou outro já está em andamento.');
    const terms = { ...base };
    const j = tx.jobs.add({
      id: uid(),
      kind: terms.id,
      people: [id],
      variant: me.history.length % 3,
      choices: {},
      published: [],
      start: 0,
      end: 0,
      phase: 'accepted',
      expires: now + day,
      terms,
    });
    me.job = j.id;
    if (a.type === 'take') {
      check(
        a.kind === 'menu' && !me.menu && p.kind === 'lobby' && near('bar'),
        'Converse com a barista para pegar o primeiro pedido.',
      );
      return { message: 'Serviço aceito! Continue no PC do seu apê.' };
    }
    check(!terms.once, 'Pegue o serviço no café.');
    if (terms.minStudio) {
      const c = tx.offices.edit(me.company);
      check(
        !c.job && p.kind === 'studio' && c.id === p.owner && c.tier >= terms.minStudio,
        'Estúdio indisponível para este projeto.',
      );
      c.job = j.id;
      j.company = c.id;
      if (a.staff) {
        const npc = economy.staff.find((t) => t.id === a.staff);
        check(npc && c.staff.includes(npc.id), 'Funcionário indisponível.');
        j.staff = npc.id;
        terms.treasury -= npc.perJob;
        if (npc.effect === 'treasury') terms.treasury += npc.value;
        if (npc.effect === 'rep') terms.rep += npc.value;
        if (npc.effect === 'timePercent')
          terms.seconds = Math.ceil((terms.seconds * (100 + npc.value)) / 100);
      }
      if (terms.players === 2) {
        const peer = tx.users.need(a.target);
        check(peer.id !== id && !peer.job, 'Escolha outra pessoa disponível.');
        j.people.push(peer.id);
        j.optIn = !!a.optIn;
        j.phase = 'proposed';
        invite(peer, 'dupla', p.id, c.name + ' · ' + terms.name, j.id);
      }
    }
  }
  const job = tx.jobs.edit(me.job);
  check(job.people.includes(id) && now < job.expires, 'Projeto não encontrado ou expirado.');
  const terms = job.terms;
  check(
    job.company ? p.kind === 'studio' && p.owner === job.company : p.kind === 'home' && p.owner === id,
    'Volte ao local de trabalho.',
  );
  const stations = p.items.filter((t) => t.kind === 'posto' && t.x !== null);
  const selected = stations.find((s) => s.id === using && near(s.id));
  check(stations.length >= terms.players && selected, 'Use um posto de trabalho disponível.');
  if (terms.players === 2) {
    job.stations ??= {};
    check(
      !Object.entries(job.stations).some(([pid, obj]) => pid !== id && obj === selected.id),
      'O outro posto está reservado. Clique no posto livre.',
    );
    job.stations[id] = selected.id;
  }
  if (a.type === 'start') {
    check(a.kind === job.kind && !job.start && !job.choices[id], 'Sua contribuição já foi registrada.');
    const role = job.people.indexOf(id);
    check(
      a.choice && correct(job.kind, job.variant, role, a.choice),
      'Confira a pista e tente outra combinação.',
    );
    job.choices[id] = a.choice;
    if (job.people.some((pid) => !job.choices[pid]))
      return { message: 'Convite enviado. Aguardando a contribuição da outra pessoa.' };
    job.phase = 'working';
    job.start = now;
    job.end = now + terms.seconds * 1000;
    return { message: 'Trabalho iniciado!' };
  }
  check(
    a.type === 'publish' &&
      a.id === job.id &&
      job.start &&
      now >= job.end &&
      (job.phase === 'working' || job.phase === 'ready'),
    'Ainda não é hora de entregar.',
  );
  check(!job.published.includes(id), 'Sua publicação já foi confirmada.');
  job.published.push(id);
  if (job.published.length !== terms.players)
    return { message: 'Sua parte está pronta. Aguardando a outra publicação.' };
  const authors = job.people.map((pid) => tx.users.need(pid).name).join(' + ');
  const record = terms.name + ' · ' + job.people.map((pid) => job.choices[pid]).join(' / ') + ' · ' + authors;
  for (const pid of job.people) {
    const member = tx.users.edit(pid);
    check(member.job === job.id, 'A participação mudou.');
    delete member.job;
    tx.transfer(job.id, member, terms.walletEach, terms.xpEach, terms.id);
    if (terms.once) member.menu = job.choices[pid];
    history(member, record, now);
  }
  if (job.company) {
    const c = tx.offices.edit(job.company);
    check(c.job === job.id, 'O projeto já foi alterado.');
    delete c.job;
    tx.transfer(job.id, c, terms.treasury, terms.rep, terms.id);
    history(c, record + ' · +' + terms.treasury + ' VC', now);
    if (job.kind === 'dupla' && job.optIn)
      tx.posters.add({ id: job.id, room: p.id, name: c.name, variant: job.variant, at: now });
  }
  job.phase = 'delivered';
  for (const t of tx.tickets.all()) if (t.job === job.id) tx.tickets.remove(t.id);
  return { message: 'Entregue! +' + terms.walletEach + ' VC · +' + terms.xpEach + ' XP' };
}
