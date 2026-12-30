import { z } from 'zod';
import { fields, normalizeLook, wardrobe, type Garment } from '../../packages/content/wardrobe.ts';
import type { Look } from '../../packages/shared/index.ts';
import { check, type Changeset, type User } from './db.ts';

const index = (field: keyof Look) =>
  z
    .int()
    .min(0)
    .max(wardrobe[field].options.length - 1);
export const lookSchema = z.strictObject({
  skin: index('skin'),
  hair: index('hair'),
  color: index('color'),
  top: index('top'),
  pants: index('pants'),
  accessory: index('accessory'),
  shoes: index('shoes').optional(),
  glasses: index('glasses').optional(),
  hat: index('hat').optional(),
  eyes: index('eyes').optional(),
});

// Both first-time creation and profile changes use the same ownership check.
export function equip(look: Look, owned: string[] = []): Look {
  const normalized = normalizeLook(look);
  for (const field of fields) {
    const choice = normalized[field] ?? 0;
    const option = wardrobe[field].options[choice];
    check(option, 'Escolha uma peça disponível.');
    check(option.price === 0 || owned.includes(`${field}:${choice}`), 'Compre a peça antes de usá-la.');
  }
  return normalized;
}

const shop = new Map<string, Garment>(
  fields.flatMap((field) => wardrobe[field].options.map((option, i) => [`${field}:${i}`, option] as const)),
);
export function purchase(tx: Changeset, me: User, item: string | undefined) {
  check(item, 'Escolha uma peça.');
  const option = shop.get(item);
  check(option && option.price > 0, 'Essa peça não está à venda.');
  check(!me.owned.includes(item), 'Essa peça já está no seu guarda-roupa.');
  tx.transfer('outfit/' + item, me, -option.price, 0, 'Guarda-roupa · ' + option.name);
  me.owned.push(item);
}
