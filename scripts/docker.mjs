import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const key = '/keys/session';
try {
  writeFileSync(key, randomBytes(48).toString('hex'), { flag: 'wx', mode: 0o600 });
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
}
process.env.SESSION_SECRET = readFileSync(key, 'utf8');
await import('../apps/server/index.ts');
