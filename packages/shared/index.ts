import config from '../content/economia.json';
export const economy = {
  ...config,
  items: config.items as [string, string, number, number, number, string][],
};
export type Look = {
  skin: number;
  hair: number;
  color: number;
  top: number;
  pants: number;
  accessory: number;
  shoes?: number;
  glasses?: number;
  hat?: number;
  eyes?: number;
};
export type Point = { x: number; y: number };
export type Item = { id: string; kind: string; x: number | null; y: number | null; rot: number; v: number };
export type Person = { id: string; name: string; look: Look };
export type Actor = Person &
  Point & {
    dir: number;
    anim: 'idle' | 'walk' | 'sit' | 'type' | 'wave' | 'cheer';
    seq?: number;
    using?: string;
  };
export type Chat = { id: string; name: string; text: string; at: number };
export type Place = {
  id: string;
  kind: 'lobby' | 'home' | 'studio';
  name: string;
  tier: number;
  w: number;
  h: number;
  items: Item[];
  staff: string[];
  access: 'private' | 'invite' | 'open';
  v: number;
};
export type Job = {
  id: string;
  kind: string;
  variant: number;
  people: string[];
  choices: Record<string, string>;
  published: string[];
  start: number;
  end: number;
  staff?: string;
  optIn?: boolean;
};
export type Proposal = { id: string; by: string; op: Action; cost: number; expires: number };
export type Company = {
  id: string;
  name: string;
  members: Person[];
  cash: number;
  rep: number;
  tier: number;
  staff: string[];
  proposals: Proposal[];
  job?: Job;
  history: string[];
};
export type Invite = {
  id: string;
  by: string;
  name: string;
  to: string;
  kind: 'visit' | 'partner' | 'dupla';
  room: string;
  label: string;
  expires: number;
};
export type State = {
  me: Person & {
    linked: boolean;
    owned: string[];
    wallet: number;
    xp: number;
    tier: number;
    menu?: string;
    muted: string[];
    blocked: string[];
    history: string[];
  };
  place: Place;
  editable: boolean;
  company?: Company;
  job?: Job;
  invites: Invite[];
  outgoing: Invite[];
  directory: { id: string; name: string; count: number }[];
  posters: { room: string; name: string; variant: number }[];
  now: number;
};
export type Action = {
  type:
    | 'walk'
    | 'travel'
    | 'chat'
    | 'wave'
    | 'coffee'
    | 'profile'
    | 'outfit'
    | 'mute'
    | 'block'
    | 'report'
    | 'kick'
    | 'access'
    | 'invite'
    | 'accept'
    | 'reject'
    | 'revoke'
    | 'found'
    | 'leave'
    | 'buy'
    | 'move'
    | 'store'
    | 'expand'
    | 'hire'
    | 'fire'
    | 'approve'
    | 'deny'
    | 'take'
    | 'start'
    | 'publish'
    | 'cancel'
    | 'restore';
  id?: string;
  kind?: string;
  x?: number;
  y?: number;
  target?: string;
  text?: string;
  look?: Look;
  rot?: number;
  v?: number;
  staff?: string;
  choice?: string;
  optIn?: boolean;
};
export type Reply = { requestId: string; error?: string; message?: string; use?: string; itemId?: string };
export type Auth = 'guest' | 'login' | 'link' | 'logout' | 'delete';
export type Edit = { item: Item; x: number; y: number; rot: number; error?: string };
export type UIProps = {
  state?: State;
  actors: Actor[];
  chats: Chat[];
  status: 'title' | 'connecting' | 'online' | 'offline';
  auth: (
    mode: Auth,
    login?: string,
    password?: string,
    creator?: { name: string; look: Look },
  ) => Promise<void>;
  send: (a: Action) => Promise<Reply>;
  use?: { id: string; nonce: number };
  notice?: { text: string; nonce: number };
  edit?: Edit;
  setEdit: (e?: Edit) => void;
  camera: (op: 'in' | 'out' | 'center') => void;
  reduce: boolean;
  setReduce: (b: boolean) => void;
};
// travel id = 'home'|'studio'|'lobby' ou directory.id. invite kind e target=player id, text=nome da empresa se fundar. accept/reject/revoke/approve/deny id. profile text + look. outfit kind='campo:índice'. mute/block/kick/report/coffee target pessoa, text motivo. access kind. found text. buy/hire/fire kind. move/store id+v (+x,y,rot). take kind=menu. start kind,choice,staff?,target? (parceiro),optIn?. publish/cancel id=job.id. restore último PC.
