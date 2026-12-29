import { it, expect } from 'vitest';
import { economy, type Item, type Place } from '../packages/shared/index';
import {
  cells,
  goal,
  invalid,
  layer,
  project,
  route,
  spawn,
  unproject,
  walkable,
} from '../packages/shared/grid';
const lobby: Place = {
  id: 'lobby',
  name: 'Salão',
  w: 13,
  h: 13,
  items: [],
  staff: [],
  tier: 0,
  v: 1,
  access: 'open',
  kind: 'lobby',
};
it('inverte as coordenadas Tiled nos quatro cantos', () => {
  for (const x of [0, 12])
    for (const y of [0, 12]) {
      const a = project({ x, y });
      expect(unproject(a.x, a.y)).toEqual({ x, y });
    }
});
it('alcança todos os pontos de uso sem atravessar móveis', () => {
  for (const { id } of layer('interaction')) {
    const path = route(lobby, spawn(lobby), goal(lobby, spawn(lobby), id)!);
    expect(path?.length).toBeGreaterThan(0);
    let prev = spawn(lobby);
    for (const pt of path!) {
      expect(walkable(lobby, pt)).toBe(true);
      expect(Math.abs(pt.x - prev.x) + Math.abs(pt.y - prev.y)).toBe(1);
      prev = pt;
    }
  }
});
it('preserva a saída e a área de um móvel girado', () => {
  const p: Place = { ...lobby, kind: 'home', w: 6, h: 6 };
  const i: Item = { id: 'a', kind: 'sofa', rot: 0, x: 4, y: 1, v: 1 };
  expect(invalid(p, i)).toMatch(/porta/);
  i.rot = 1;
  expect(invalid(p, i)).toBe('');
  expect(cells(i)).toEqual([
    { x: 4, y: 1 },
    { x: 4, y: 2 },
  ]);
  p.items = [i];
  expect(invalid(p, { ...i, id: 'b' })).toMatch(/móvel/);
});
it('confere as rotas de economia do catálogo', () => {
  const sum = (ids: string[], field: 'walletEach' | 'xpEach' | 'treasury' | 'rep') =>
    ids.reduce((a, id) => a + economy.jobs.find((j) => j.id === id)![field], 0);
  const intro = ['menu', 'site', 'mapa'];
  expect(economy.initial.wallet + sum(intro, 'walletEach') - 35 - economy.home[1].cost).toBe(170);
  expect(sum(intro, 'xpEach')).toBe(60);
  const solo = [...Array(6).fill('agenda'), ...Array(9).fill('feira')];
  expect(sum(solo, 'treasury') - economy.studio[1].cost - economy.studio[2].cost).toBe(120);
  expect(sum(solo, 'rep')).toBe(360);
});
