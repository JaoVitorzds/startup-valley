import { createRoot } from 'react-dom/client';
import { ColyseusSDK, type Room } from '@colyseus/sdk';
import type { Action, Reply, UIProps, State, Chat, Actor } from '../../packages/shared';
import { goal, invalid } from '../../packages/shared/grid';
import { App } from './ui/App';
import { startWorld } from './world/scene';
const root = createRoot(document.querySelector('#root')!);
let room: Room | undefined,
  retries = 0,
  generation = 0,
  nonce = 0;
const waiting = new Map<string, (r: Reply) => void>();
const render = () => root.render(<App {...props} />);
function notice(text: string) {
  props.notice = { text, nonce: ++nonce };
  render();
}
function use(id: string) {
  if (id === 'lift') world.door();
  props.use = { id, nonce: ++nonce };
  render();
}
const props: UIProps = {
  status: 'title',
  actors: [],
  chats: [],
  reduce:
    localStorage.getItem('reduce') === 'true' ||
    (localStorage.getItem('reduce') === null && matchMedia('(prefers-reduced-motion)').matches),
  setReduce(b) {
    props.reduce = b;
    localStorage.setItem('reduce', String(b));
    render();
  },
  camera(op) {
    world.cameraOp(op);
  },
  setEdit(edit) {
    props.edit =
      edit && props.state
        ? {
            ...edit,
            error: invalid(props.state.place, { ...edit.item, x: edit.x, y: edit.y, rot: edit.rot }),
          }
        : undefined;
    render();
  },
  async auth(mode, login, password, creator) {
    const last = props.status;
    if (!props.state) {
      props.status = 'connecting';
      render();
    }
    try {
      const res = await fetch('/api/' + mode, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password, ...creator }),
        signal: AbortSignal.timeout(18000),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Não foi possível entrar');
      generation++;
      const prev = room;
      room = undefined;
      await prev?.leave().catch(() => {});
      if (mode === 'logout' || mode === 'delete') {
        Object.assign(props, {
          state: undefined,
          status: 'title',
          actors: [],
          chats: [],
          edit: undefined,
          use: undefined,
          notice: undefined,
        });
        world.clear();
        render();
        return;
      }
      await join(generation);
    } catch (e) {
      props.status = last;
      render();
      throw e;
    }
  },
  async send(action: Action) {
    const requestId = crypto.randomUUID();
    if (!room || props.status !== 'online') return { requestId, error: 'Reconectando ao prédio…' };
    if (action.type === 'walk' && props.state) {
      const self = props.actors.find((a) => a.id === props.state!.me.id);
      const target =
        action.target && self
          ? goal(props.state.place, { x: Math.round(self.x), y: Math.round(self.y) }, action.target)
          : action.x != null && action.y != null
            ? { x: action.x, y: action.y }
            : null;
      if (target) world.marker(target);
    }
    return new Promise<Reply>((resolve) => {
      const timer = setTimeout(() => {
        waiting.delete(requestId);
        resolve({ requestId, error: 'O prédio demorou a responder. Confira o resultado antes de repetir.' });
      }, 22000);
      waiting.set(requestId, (r) => {
        clearTimeout(timer);
        resolve(r);
      });
      room!.send('act', { ...action, requestId });
    });
  },
};
function lost(ticket: number) {
  if (ticket !== generation) return;
  room = undefined;
  for (const [requestId, resolve] of waiting) resolve({ requestId, error: 'Conexão interrompida' });
  waiting.clear();
  props.status = 'offline';
  render();
  const attempt = ++generation;
  setTimeout(
    () => {
      if (attempt === generation) join(attempt).catch(() => lost(attempt));
    },
    Math.min(12000, 600 * 2 ** Math.min(retries++, 5)) + Math.random() * 400,
  );
}
async function join(ticket: number) {
  const client = new ColyseusSDK(location.origin);
  const next = await client.joinOrCreate('valley');
  if (ticket !== generation) {
    void next.leave();
    return;
  }
  next.reconnection.enabled = false;
  room = next;
  retries = 0;
  next.onLeave(() => lost(ticket));
  next.onMessage('state', (s: State) => {
    if (ticket !== generation) return;
    if (props.state?.place.id !== s.place.id) {
      props.edit = undefined;
      props.chats = [];
      props.actors = [];
      world.clear();
    }
    props.state = s;
    props.status = 'online';
    render();
  });
  let signature = '';
  next.onMessage('frame', (actors: Actor[]) => {
    if (ticket !== generation) return;
    props.actors = actors;
    const key = actors.map((a) => a.id + a.name + JSON.stringify(a.look)).join('|');
    if (key !== signature) {
      signature = key;
      render();
    }
  });
  next.onMessage('chat', (c: Chat) => {
    props.chats = [...props.chats.slice(-79), c];
    world.speak(c);
    render();
  });
  next.onMessage('reply', (r: Reply) => {
    if (r.use && !r.error) use(r.use);
    waiting.get(r.requestId)?.(r);
    waiting.delete(r.requestId);
  });
  next.onMessage('notice', notice);
}
const world = startWorld(props, use, notice);
render();
