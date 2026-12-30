import { getSprite } from '../../../assets/src/atlas';
import { tower, street, taxi } from './tower';
import * as Phaser from 'phaser';
import type { Point, State, Actor, Look, Chat, UIProps } from '../../../packages/shared';
import { interior, surround, ceiling } from './rooms';
import { cells, layer, project, unproject, walkable } from '../../../packages/shared/grid';
import { avatar } from '../../../assets/src/avatar';
import {
  Pixels as P,
  ink as K,
  gold as G,
  coral as R,
  cream as C,
  sea as T,
} from '../../../assets/src/pixels';
import { sky, lobbyBase, boothBack, counter, doors, star, pendant } from './art';
type Shape = HTMLCanvasElement | HTMLImageElement;
type Hit = { x: number; y: number; w: number; h: number; id: string; mask?: Uint8ClampedArray };
const poses = {
  idle: [0, 4, 400],
  walk: [4, 6, 100],
  sit: [10, 2, 680],
  type: [12, 4, 142],
  wave: [16, 4, 146],
  cheer: [20, 4, 158],
};
const npc = (hair: number, top: number, accessory: number, skin = 0, color = 0): Look => ({
  hair,
  skin,
  top,
  accessory,
  color,
  pants: 0,
});
const minmax = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
export function startWorld(model: UIProps, use: (id: string) => void, notice: (m: string) => void) {
  const speech = document.getElementById('speech')!;
  const cache = new Map<string, Shape>(),
    people = new Map<string, Point>(),
    bubbles: { node: HTMLElement; id: string; until: number }[] = [];
  function art(key: string, make?: () => HTMLCanvasElement): Shape {
    let img = cache.get(key) ?? getSprite(key);
    if (!img) {
      if (make) img = make();
      else {
        img = new Image();
        img.src = '/art/' + key + '.png';
      }
      cache.set(key, img);
    }
    return img;
  }
  const pixel = (key: string, make: () => P) => art(key, () => make().canvas());
  let ctx: CanvasRenderingContext2D,
    t = 0,
    cent = { x: 0, y: 157 },
    manual = false,
    snap = true,
    zoom = 0,
    doorAt = -10000,
    mark: Point | undefined,
    markUntil = 0;
  let hits: Hit[] = [],
    layers: { z: number; draw: () => void }[] = [];
  const masks = new WeakMap<Shape, Uint8ClampedArray>();
  function silhouette(img: Shape) {
    const saved = masks.get(img);
    if (saved) return saved;
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, img.width, img.height).data;
    masks.set(img, data);
    return data;
  }
  const offset = { x: 0, y: 0 };
  let scale = 2;
  function clear() {
    snap = true;
    manual = false;
    people.clear();
    speech.replaceChildren();
    bubbles.length = 0;
    hits = [];
    mark = undefined;
    doorAt = -10000;
  }
  const later = (z: number, draw: () => void) => layers.push({ z, draw });
  function stamp(img: Shape, x: number, y: number, id?: string, flip = false) {
    if (img instanceof HTMLImageElement && !img.naturalWidth) return;
    x = Math.round(x);
    y = Math.round(y);
    if (flip) {
      ctx.save();
      ctx.translate(x + img.width, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else ctx.drawImage(img, x, y);
    if (id)
      hits.push({
        x,
        y,
        w: img.width,
        h: img.height,
        id,
        mask: !flip && model.state?.place.kind !== 'lobby' ? silhouette(img) : undefined,
      });
  }
  function shadow(x: number, y: number, w = 15, h = 5) {
    ctx.fillStyle = '#54235165';
    for (let k = -h; k <= h; k++) {
      const n = Math.round(w * Math.sqrt(1 - (k / (h + 0.2)) ** 2));
      ctx.fillRect(Math.round(x) - n - 2, Math.round(y) + k, n * 2, 1);
    }
  }
  function prop(key: string, x: number, y: number, id?: string, lift = 0, flip = false) {
    const img = art(key);
    shadow(
      x,
      y - (key.startsWith('mesa') || key.startsWith('sofa') ? 20 : 13),
      Math.max(10, Math.round(img.width * 0.31)),
      Math.max(3, Math.round(img.width * 0.07)),
    );
    stamp(img, x - img.width / 2, y - img.height + 8 + lift, id, flip);
  }
  function character(look: Look, x: number, y: number, dir: number, anim: Actor['anim'], id?: string) {
    const key = 'a' + JSON.stringify(look);
    if (!cache.has(key) && cache.size > 100) {
      for (const name of cache.keys()) if (name.startsWith('a{')) cache.delete(name);
    }
    const sheet = art(key, () => avatar(look));
    const [index, n, ms] = poses[anim] || poses.idle;
    let f = index + (Math.floor(t / ms) % n);
    if (f === 3 && t % 400 > 90) f = 0;
    ctx.drawImage(sheet, 48 * f, 80 * dir, 48, 80, Math.round(x) - 24, Math.round(y) - 72, 48, 80);
    if (id) hits.push({ x: x - 17, y: y - 65, w: 34, h: 65, id });
  }
  function indicator(x: number, y: number) {
    const a = pixel('cursor', () => {
      const p = new P(18, 15);
      p.poly(
        [
          [1, 1],
          [16, 1],
          [9, 13],
        ],
        G[2],
        K,
      );
      p.line(3, 2, 14, 2, G[4]);
      return p;
    });
    stamp(a, x - 9, y - 16 + (model.reduce ? 0 : Math.round(Math.sin(t * 0.005) * 2)));
  }
  function diamond(x: number, y: number, bad = false) {
    const colour = bad ? '#b5293d' : '#16766a';
    ctx.fillStyle = colour + '55';
    for (let i = -15; i <= 15; i++) {
      const a = 31 - 2 * Math.abs(i);
      ctx.fillStyle = colour + '55';
      ctx.fillRect(x - a, y + i, a * 2, 1);
      ctx.fillStyle = colour;
      ctx.fillRect(x - a, y + i, 3, 1);
      ctx.fillRect(x + a - 3, y + i, 3, 1);
      if (bad) {
        ctx.fillRect(x - i, y + i, 3, 1);
        ctx.fillRect(x + i, y + i, 3, 1);
      }
    }
  }
  function lobby(s: State) {
    stamp(pixel('base', lobbyBase), -448, -160);
    const door = pixel('door', doors),
      phase = Math.max(0, Math.min(1, (t - doorAt) / 420, (doorAt + 1700 - t) / 420));
    for (const sign of [-1, 1]) {
      const x = sign * 34;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 22, -20, 44, 74);
      ctx.clip();
      for (const side of [-1, 1])
        stamp(door, x + (side < 0 ? -22 : 0) + side * Math.floor(phase * 6) * 3, -20, undefined, side > 0);
      ctx.restore();
    }
    hits.push({ x: -74, y: -86, w: 148, h: 145, id: 'lift' });
    for (const d of [-1, 1]) {
      const x = 214 * d,
        cafe = d > 0,
        id = cafe ? 'bar' : 'desk';
      stamp(
        pixel(id + 'back', () => boothBack(cafe)),
        x - 92,
        -2,
        id,
      );
      for (let k = -68; k <= 68; k += 15) shadow(x + k, 161 + Math.round(k * d * 0.22), 20, 8);
      character(cafe ? npc(1, 1, 3, 3) : npc(3, 3, 1), x, 134, cafe ? 1 : 0, 'idle');
      stamp(
        pixel(id + 'counter', () => counter(cafe)),
        x - 93,
        81,
        id,
      );
      stamp(
        pixel('pendant', () => {
          const p = new P(40, 168);
          pendant(p, 20, 152);
          return p;
        }),
        d * 166,
        -191,
      );
      if (cafe) {
        for (let i = 0; i < 3; i++) {
          const a = Math.floor((t / 120 + i * 2) % 6);
          ctx.fillStyle = '#fff8ddc0';
          ctx.fillRect(x - 7 + i * 3 + Math.round(Math.sin(a)), 104 - a * 2, 2, 3);
        }
        if (!s.me.menu && !s.job) {
          stamp(art('cup'), x - 11, 34, 'bar');
          indicator(x, 34);
        }
        if (s.posters.length > 0) {
          ctx.fillStyle = '#301d39';
          ctx.fillRect(x - 48, 49, 33, 14);
          ctx.fillStyle = '#ffdf8d';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('Nº ' + String(1 + (Math.floor(t / 9000) % 99)), x - 46, 60);
        }
        if (s.me.menu) {
          const img = pixel('menu' + s.me.menu, () => {
            const p = new P(42, 30);
            p.box(0, 0, 42, 30, K);
            p.rect(2, 2, 38, 26, C[3]);
            p.rect(4, 4, 34, 22, T[0]);
            for (let i = 0; i < 3; i++) {
              if (s.me.menu === 'Fotos maiores') p.oval(11, 9 + i * 7, 4, 3, R[3]);
              else p.rect(7, 7 + i * 7, 20, 2, C[3]);
              p.rect(30, 7 + i * 7, 5, 2, G[3]);
            }
            return p;
          });
          stamp(img, x + 35, 47, 'bar');
        }
      }
      stamp(art('samambaia'), d * 246 - 24, -91);
      stamp(art('samambaia'), d * 129 - 24, -108);
      const rx = d * 191,
        ry = 292;
      stamp(
        pixel('rug', () => {
          const p = new P(172, 82);
          for (let j = 0; j < 7; j++)
            p.poly(
              [
                [86, 2 + j],
                [170 - 2 * j, 41],
                [86, 80 - j],
                [2 + j * 2, 41],
              ],
              [K, R[0], R[2], C[3], R[2], R[1], R[2]][j],
            );
          for (let i = -3; i <= 3; i++) star(p, 86 + 17 * i, 41, 6, C[3]);
          return p;
        }),
        rx - 86,
        ry - 35,
      );
    }
    for (const p of layer('furniture')) {
      const { x, y } = project(p);
      if (p.id === 'left' || p.id === 'right')
        later(y - 2, () => prop(p.id === 'left' ? 'sofa-3' : 'sofa-0', x * 1.03, y + 16, p.id));
      if (p.id.startsWith('table'))
        later(y + 2, () => {
          prop('mesa-0', x * 1.16, y + 6, undefined, 0, x < 0);
          stamp(art('caneca'), x * 1.16 - 12, y - 50);
        });
      if (['plant', 'palm', 'greenL', 'greenR'].includes(p.id))
        later(y, () =>
          prop(
            p.id === 'plant' || p.id === 'greenR' ? 'planta-0' : 'palmeira-0',
            x,
            y + 12,
            undefined,
            model.reduce ? 0 : Math.round(Math.sin(t * 0.002 + x)),
          ),
        );
      if (p.id === 'poster')
        later(y - 2, () => {
          const a = pixel('sign', () => {
            const p = new P(39, 53);
            p.rect(4, 20, 4, 32, K);
            p.rect(32, 20, 4, 32, K);
            p.box(0, 0, 39, 44, K, 2);
            p.rect(2, 2, 35, 40, 'c26639');
            p.rect(4, 4, 31, 36, C[3]);
            p.rect(6, 6, 27, 32, T[1]);
            p.rect(9, 33, 21, 2, G[3]);
            return p;
          });
          shadow(x, y, 20, 4);
          stamp(a, x - 20, y - 51, 'poster');
          stamp(art(s.posters.length ? 'rocket' : 'star'), x - 12, y - 44, 'poster');
        });
    }
  }
  function room(s: State) {
    const p = s.place,
      studio = p.kind === 'studio',
      left = -p.h * 32,
      right = p.w * 32;
    stamp(
      pixel('inside' + p.kind + p.tier, () => interior(p)),
      left - surround,
      -ceiling,
    );
    hits.push({ x: right - 48, y: right / 2 - 145, w: 48, h: 134, id: 'lift' });
    if (studio) {
      stamp(art('painel'), left + 6, p.h * 16 - 174, 'board');
    }
    if (model.edit) {
      for (let i = 0; i < p.w; i++)
        for (let j = 0; j < p.h; j++) {
          const a = project({ x: i, y: j });
          ctx.fillStyle = '#fff0c28c';
          ctx.fillRect(a.x - 1, a.y - 1, 3, 3);
        }
    }
    for (const item of p.items) {
      const edit = model.edit?.item.id === item.id ? model.edit : undefined;
      const i = edit ? { ...item, x: edit.x, y: edit.y, rot: edit.rot } : item;
      const all = cells(i);
      if (!all.length) continue;
      const a = project(all[0]),
        b = project(all[all.length - 1]),
        x = (a.x + b.x) / 2,
        y = (a.y + b.y) / 2;
      const key = i.kind + '-' + i.rot,
        base = b.y + 24;
      const pc = i.kind === 'posto',
        rug = i.kind === 'tapete',
        isPlant = i.kind === 'planta' || i.kind === 'palmeira';
      if (edit)
        for (const cell of all) {
          const c = project(cell);
          diamond(c.x, c.y, !!edit.error);
        }
      later(edit ? 10000 : rug ? -500 : y, () => {
        const seated = pc && model.actors.find((m) => m.using === i.id && m.anim === 'type');
        const img = art(key + (seated ? '-fundo' : ''));
        if (!rug) shadow(x, y + 4, Math.round(Math.max(img.width * 0.37, 12)), 10);
        if (edit) ctx.globalAlpha = 0.73;
        const top = base - img.height;
        stamp(
          img,
          x - img.width / 2,
          top + (isPlant && !model.reduce ? Math.round(Math.sin(t * 0.002 + x)) : 0),
          rug ? undefined : i.id,
        );
        if (seated) {
          const [dx, dy] = [
            [-22, 3],
            [-14, -15],
            [22, -11],
            [14, 7],
          ][i.rot];
          character(seated.look, x + dx, y + dy, [3, 0, 1, 2][i.rot], 'type');
          stamp(art(key + '-frente'), x - img.width / 2, top, i.id);
        }
        ctx.globalAlpha = 1;
        if (edit && edit.error) {
          ctx.fillStyle = '#a12433';
          for (let k = -7; k <= 7; k++) {
            ctx.fillRect(x + k, y + k, 3, 2);
            ctx.fillRect(x - k, y + k, 3, 2);
          }
        }
        if (pc && !edit && s.job && !s.job.start && !s.job.choices[s.me.id]) {
          const fx = art('brilho');
          if (fx.width) ctx.drawImage(fx, 32 * (Math.floor(t / 140) % 5), 0, 32, 32, x + 7, top - 6, 32, 32);
        }
      });
    }
    const staffAreas: Point[] = [];
    p.staff.forEach((who, k) => {
      const active = s.company?.job?.staff === who;
      // Staff stand in clear cells, never inside a newly placed desk or the entrance.
      const preferred = [
        { x: 1, y: 2 },
        { x: 4, y: 2 },
        { x: 2, y: 5 },
      ][k];
      if (!preferred) return;
      const near = (a: Point) => Math.abs(a.x - preferred.x) + Math.abs(a.y - preferred.y);
      const free = Array.from({ length: p.w * p.h }, (_, i) => ({ x: i % p.w, y: Math.floor(i / p.w) }))
        .sort((a, b) => near(a) - near(b))
        .find(
          (pt) => pt.x < p.w - 1 && walkable(p, pt) && !staffAreas.some((a) => pt.x === a.x && pt.y === a.y),
        );
      if (!free) return;
      staffAreas.push(free);
      const { x, y } = project(free);
      const wave = !model.reduce && (t / 1000 + k * 3) % 16 < 1;
      const looks = [npc(2, 2, 0, 2, 2), npc(1, 3, 1, 1), npc(3, 1, 2, 3)];
      later(y, () => {
        shadow(x, y);
        character(
          looks[['nina', 'rui', 'bia'].indexOf(who)],
          x,
          y,
          0,
          active ? 'type' : wave ? 'wave' : 'idle',
          'board',
        );
        ctx.font = 'bold 9px Nunito';
        ctx.fillStyle = '#301d39';
        ctx.fillRect(x - 21, y - 78, 42, 12);
        ctx.fillStyle = '#fff6e3';
        ctx.fillText(who[0].toUpperCase() + who.slice(1) + ' · NPC', x - 20, y - 69, 40);
      });
    });
  }
  function player(a: Actor, s: State, dt: number) {
    const p = project(a),
      last = people.get(a.id) ?? p;
    const f = 1 - Math.exp(-dt / 58);
    last.x += (p.x - last.x) * f;
    last.y += (p.y - last.y) * f;
    people.set(a.id, last);
    if (a.anim === 'type' && a.using && s.place.items.some((i) => i.kind === 'posto' && i.id === a.using))
      return;
    const me = a.id === s.me.id,
      x = Math.round(last.x),
      y = Math.round(last.y);
    const sit = a.anim === 'sit';
    later(y + (sit ? 20 : 0), () => {
      if (!sit) shadow(x, y);
      character(a.look, x, y - (sit ? 3 : 0), a.dir, a.anim, me ? undefined : 'person:' + a.id);
      if (me && !bubbles.some((b) => b.id === a.id)) indicator(x, y - 69);
    });
  }
  function tap(s: State, x: number, y: number) {
    const grid = unproject(x, y);
    if (model.edit) {
      if (grid.x < 0 || grid.y < 0 || grid.x >= s.place.w || grid.y >= s.place.h) return;
      model.setEdit({ ...model.edit, ...grid });
      return;
    }
    const hit = hits
      .slice()
      .reverse()
      .find((b) => {
        const dx = Math.floor(x - b.x),
          dy = Math.floor(y - b.y);
        if (dx < 0 || dx >= b.w || dy < 0 || dy >= b.h) return false;
        return !b.mask || b.mask[(dy * b.w + dx) * 4 + 3] > 40;
      });
    if (hit?.id.startsWith('person:')) {
      use(hit.id);
      return;
    }
    if (!hit && !walkable(s.place, grid)) return;
    void model.send(hit ? { type: 'walk', target: hit.id } : { type: 'walk', ...grid }).then((r) => {
      if (r.error) notice(r.error);
    });
  }
  function controls(canvas: HTMLCanvasElement) {
    const fingers = new Map<number, Point>();
    let drag = false,
      start = { x: 0, y: 0 },
      dist = 0;
    function pair() {
      const [a, b] = [...fingers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY };
      fingers.set(e.pointerId, start);
      drag = fingers.size > 1;
      if (drag) dist = pair();
    };
    canvas.onpointermove = (e) => {
      const prev = fingers.get(e.pointerId);
      if (!prev) return;
      const pt = { x: e.clientX, y: e.clientY };
      fingers.set(e.pointerId, pt);
      if (fingers.size > 1) {
        const n = pair();
        if (model.state?.place.kind === 'lobby' && Math.abs(n - dist) > 48) {
          zoom = minmax(zoom + Math.sign(n - dist), -2, 2);
          dist = n;
        }
        return;
      }
      if (!drag && Math.hypot(pt.x - start.x, pt.y - start.y) > 7) drag = true;
      if (drag) {
        const place = model.state?.place;
        if (place && place.kind !== 'lobby' && innerWidth / scale >= (place.w + place.h) * 32) return;
        manual = true;
        cent.x += (prev.x - pt.x) / scale;
        cent.y += (prev.y - pt.y) / scale;
      }
    };
    canvas.onpointerup = (e) => {
      fingers.delete(e.pointerId);
      if (!drag && model.state && model.status === 'online')
        tap(model.state, e.clientX / scale - offset.x, e.clientY / scale - offset.y);
    };
    canvas.onpointercancel = (e) => fingers.delete(e.pointerId);
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (model.state?.place.kind === 'lobby' && e.deltaY) zoom = minmax(zoom - Math.sign(e.deltaY), -1, 2);
      },
      { passive: false },
    );
  }
  function showBubbles() {
    const occupied: { x: number; y: number }[] = [];
    for (const b of bubbles.slice().reverse()) {
      const pos = people.get(b.id);
      if (!pos || performance.now() > b.until) {
        b.node.remove();
        bubbles.splice(bubbles.indexOf(b), 1);
        continue;
      }
      const x = minmax((pos.x + offset.x) * scale, 110, innerWidth - 110);
      let y = (pos.y + offset.y - 71) * scale;
      for (const other of occupied)
        if (Math.abs(other.x - x) < 200 && Math.abs(other.y - y) < 62) y = other.y - 62;
      occupied.push({ x, y });
      b.node.style.left = x + 'px';
      b.node.style.top = Math.max(75, y) + 'px';
    }
  }
  class Valley extends Phaser.Scene {
    surface!: Phaser.Textures.CanvasTexture;
    image!: Phaser.GameObjects.Image;
    create() {
      this.surface = this.textures.createCanvas('view', innerWidth, innerHeight)!;
      this.image = this.add.image(0, 0, 'view').setOrigin(0);
      controls(this.game.canvas);
    }
    update(time: number, dt: number) {
      t = time;
      const s = model.state;
      scale = minmax(
        Math.max(
          1,
          Math.floor(Math.min(innerWidth / 600, innerHeight / 340)),
          innerWidth < 600 && innerHeight > 600 ? (s ? 1.5 : 1) : 1,
        ) + zoom,
        1,
        5,
      );
      const interiorScene = s && s.place.kind !== 'lobby';
      if (interiorScene) {
        // Lock scale to the room. A narrow display follows the actor. All gestures remain inside the floor plan.
        const tiles = s.place.w + s.place.h;
        const targetWidth = tiles * 32 + 38;
        scale = Math.max(
          innerHeight / Math.min(406, tiles * 16 + 176),
          innerWidth / (tiles * 32 + surround * 2 - 16),
          Math.min(innerWidth / targetWidth, innerHeight / Math.min(327, tiles * 16 + 96)),
        );
      }
      const w = Math.ceil(innerWidth / scale),
        h = Math.ceil(innerHeight / scale);
      if (this.surface.width !== w || this.surface.height !== h) {
        this.surface.setSize(w, h);
        this.image.setDisplaySize(w * scale, h * scale);
      }
      ctx = this.surface.context;
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffc38e';
      ctx.fillRect(0, 0, w, h);
      const level = s?.place.tier || 0;
      if (!interiorScene) {
        const bg = pixel('sky' + level, () => sky(1560, 1060, level));
        ctx.drawImage(
          bg,
          Math.floor(780 - w / 2),
          s?.place.kind === 'lobby' ? 45 : 0,
          w,
          s ? h : Math.min(h, 430),
          0,
          0,
          w,
          h,
        );
      }
      if (!s) {
        const factor = w >= h ? Math.min(h / 463, w / 510) : Math.min(w / 320, h / 620);
        const cx = Math.round((w >= h ? 0.64 : 0.5) * w),
          base = Math.round(h * (w >= h ? 0.9 : 0.76));
        ctx.save();
        ctx.translate(cx, base);
        ctx.scale(factor, factor);
        ctx.fillStyle = '#513953';
        ctx.fillRect(-600, 54, 1200, 400);
        stamp(pixel('avenue', street), -530, -287);
        stamp(pixel('tower', tower), -150, -402);
        for (let i = 0; i < 8; i++) {
          const x =
            [-171, -135, -19, 14, 71, 87, 159, 197][i] +
            (model.reduce ? 0 : Math.round(8 * Math.sin(t * 0.00075 + i)));
          const y = 12 - (i % 3) * 5;
          ctx.fillStyle = '#56314a';
          ctx.fillRect(x - 6, y, 12, 2);
          ctx.fillRect(x - 3, y - 18, 6, 18);
          ctx.fillRect(x - 4, y - 21, 8, 7);
          ctx.fillStyle = ['#ef6741', '#ffc33a', '#1d6761'][i % 3];
          ctx.fillRect(x - 4, y - 14, 8, 9);
          ctx.fillStyle = '#ffb36c';
          ctx.fillRect(x - 2, y - 18, 5, 4);
          ctx.fillStyle = '#f9d89f';
          ctx.fillRect(x - 4, y - 1, 3, 2);
          ctx.fillRect(x + 1, y - 1, 3, 2);
        }
        if (!model.reduce) {
          const pos = Math.round(((time * 0.041 + 285) % 1060) - 548);
          stamp(pixel('taxi', taxi), pos, 5);
          ctx.fillStyle = '#fff4a9';
          for (let i = 0; i < 10; i++)
            if ((i + Math.floor(t / 480)) % 3 === 0) ctx.fillRect(-51 + i * 9, -42, 3, 3);
          ctx.fillStyle = '#301d39';
          for (let i = 0; i < 6; i++) {
            const x = ((Math.floor(t * 0.009) + i * 16) % 720) - 414,
              y = -324 + Math.round(Math.sin(t / 480 + i) * 3) + i * 6;
            ctx.fillRect(x, y, 3, 1);
            ctx.fillRect(x + 3, y + 1, 2, 1);
            ctx.fillRect(x + 5, y, 3, 1);
          }
        }
        ctx.restore();
        return;
      }
      const self = model.actors.find((a) => a.id === s.me.id);
      const at = model.edit
        ? project({ x: minmax(model.edit.x, 0, s.place.w - 1), y: minmax(model.edit.y, 0, s.place.h - 1) })
        : self
          ? project(self)
          : { x: 0, y: 224 };
      const f = snap || model.reduce ? 1 : 1 - Math.exp(-dt / 100);
      if (interiorScene) {
        const place = s.place,
          midX = (place.w - place.h) * 16;
        const depth = (place.w + place.h) * 16;
        const rangeX = Math.max(0, (depth * 2 + 26 - w) / 2);
        const top = -113 + h / 2,
          bottom = depth - 16 + Math.max(42, 110 / scale) - h / 2;
        const midY = (depth - 90) / 2;
        const limitX = (n: number) => minmax(n, midX - rangeX, midX + rangeX);
        const limitY = (n: number) => minmax(n, Math.min(midY, top), Math.max(midY, bottom));
        const focus = self || model.edit ? at : { x: midX, y: midY };
        if (w >= depth * 2) manual = false;
        if (!manual) {
          const targetY = minmax(midY, focus.y - h / 2 + Math.max(40, 122 / scale), focus.y + h / 2 - 108);
          cent.x += (limitX(focus.x) - cent.x) * f;
          cent.y += (limitY(targetY) - cent.y) * f;
        }
        cent.x = limitX(cent.x);
        cent.y = limitY(cent.y);
      } else {
        const reachX = Math.max(0, 440 - w / 2);
        const centerY = minmax(Math.round(h / 2) - 103, 123, 165);
        const targetX =
          w >= 560
            ? minmax(at.x, -110, 110) * 0.2 + Math.sign(at.x) * Math.max(0, Math.abs(at.x) - w / 2 + 95)
            : at.x;
        const targetY =
          centerY + Math.max(0, at.y - (centerY + h / 2 - 76)) + Math.min(0, at.y - (centerY - h / 2 + 114));
        if (!manual) {
          cent.x += (targetX - cent.x) * f;
          cent.y += (targetY - cent.y) * f;
        }
        cent.x = minmax(cent.x, -reachX, reachX);
        cent.y = minmax(cent.y, 0, 370);
      }
      snap = false;
      offset.x = Math.round(w / 2 - cent.x);
      offset.y = Math.round(h / 2 - cent.y);
      ctx.translate(offset.x, offset.y);
      hits = [];
      layers = [];
      if (s.place.kind === 'lobby') lobby(s);
      else room(s);
      if (mark && t < markUntil) {
        const { x, y } = project(mark);
        diamond(x, y);
      }
      if (s.place.kind === 'lobby')
        for (const d of [-1, 1]) {
          later(210, () => prop('palmeira-0', 327 * d, 214));
          later(346, () => prop('planta-0', 292 * d, 357));
          for (let i = -1; i <= 1; i++)
            later(181 + i * 6, () => prop('banco-0', 211 + i * 28, 189 + i * 6, 'bar'));
        }
      for (const a of model.actors) player(a, s, dt);
      layers
        .sort((a, b) => a.z - b.z)
        .forEach((l) => {
          l.draw();
        });
      showBubbles();
    }
  }
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'world',
    width: innerWidth,
    height: innerHeight,
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [Valley],
  });
  return {
    clear,
    cameraOp(op: 'in' | 'out' | 'center') {
      if (op === 'center') {
        manual = false;
        zoom = 0;
        snap = true;
      } else if (model.state?.place.kind === 'lobby') zoom = minmax(zoom + (op === 'in' ? 1 : -1), -2, 2);
    },
    door() {
      doorAt = t;
    },
    marker(pt: Point) {
      mark = pt;
      markUntil = t + 1850;
      manual = false;
    },
    speak(msg: Chat) {
      const node = document.createElement('div');
      node.className = 'bubble';
      const span = document.createElement('span');
      span.textContent = msg.text;
      node.append(span);
      speech.append(node);
      bubbles.push({ node, id: msg.id, until: performance.now() + 5200 });
      if (bubbles.length > 3) bubbles.shift()?.node.remove();
    },
  };
}
