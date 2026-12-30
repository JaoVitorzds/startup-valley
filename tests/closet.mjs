// Local only. Tests a linked account and its personal wardrobe across sessions.
import 'dotenv/config';
import { chromium, webkit, expect } from '@playwright/test';
import { MongoClient } from 'mongodb';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
assert.match(process.env.MONGO_URI ?? '', /^mongodb:\/\/(localhost|127\.0\.0\.1):[0-9]+\//);
const dbName = 'sv_test_closet_' + randomUUID().replaceAll('-', '');
const client = new MongoClient(process.env.MONGO_URI),
  db = client.db(dbName);
const origin = 'http://127.0.0.1:2596',
  out = '.local/closet/';
let server, chrome, phone, p;
const login = 'test_' + randomBytes(5).toString('hex'),
  password = randomBytes(18).toString('hex');
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const click = (name) => button(name).click();
const dialog = () => p.getByRole('dialog');
const shots = async (name) => {
  await wait(510);
  await p.screenshot({ path: out + name + '.png' });
};
const field = (name) => p.locator('[data-field="' + name + '"]');
const style = (id) => p.locator('[data-style="' + id + '"]');
const errors = [];
async function start() {
  server = spawn(process.execPath, ['--import', 'tsx', 'apps/server/index.ts'], {
    windowsHide: true,
    stdio: ['ignore', 'inherit', 'inherit'],
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '2596',
      ORIGIN: origin,
      NODE_ENV: 'test',
      MONGO_DB: dbName,
      SV_FAST_WALK: '1',
    },
  });
  for (let i = 0; i < 120; i++) {
    if (server.exitCode !== null) throw Error('Falha no processo isolado');
    if (
      await fetch(origin + '/ready')
        .then((r) => r.ok)
        .catch(() => false)
    )
      return;
    await wait(120);
  }
  throw Error('Servidor indisponível');
}
async function stop() {
  if (server && server.exitCode === null && server.signalCode === null) {
    const e = once(server, 'exit');
    server.kill();
    await e;
  }
}
async function open(browser, mobile = false) {
  p = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    locale: 'pt-BR',
    isMobile: mobile,
    hasTouch: mobile,
  });
  p.setDefaultTimeout(11000);
  p.on('pageerror', (err) => errors.push(err.name));
  await p.goto(origin);
}
async function identify() {
  await p.getByLabel('Usuário', { exact: true }).fill(login);
  await p.getByLabel('Senha', { exact: true }).fill(password);
}
async function home() {
  await click('Elevador');
  await click(/Meu apartamento/);
  await button('Computador').waitFor();
}
try {
  await mkdir(out, { recursive: true });
  await start();
  chrome = await chromium.launch();
  await open(chrome);
  await click('Entrar');
  await p.getByLabel('Nome de exibição').fill('Yara');
  const chosen = {
    hair: 7,
    skin: 4,
    eyes: 2,
    color: 4,
    top: 5,
    pants: 5,
    shoes: 1,
    glasses: 2,
    hat: 3,
    accessory: 0,
  };
  for (const [k, v] of Object.entries(chosen)) {
    await field(k).click();
    await style(k + ':' + v).click();
  }
  await field('hair').click();
  await shots('criacao');
  await click('Criar conta');
  await p.getByLabel('Usuário', { exact: true }).waitFor();
  await shots('cadastro');
  await identify();
  await click('Criar conta e entrar');
  await expect(p.locator('.sv-wallet')).toHaveText('300 VC');
  assert.deepEqual((await db.collection('users').findOne({ name: 'Yara' })).look, chosen);
  await click(/Editar perfil/);
  await click('Loja');
  await field('accessory').click();
  await style('accessory:7').click();
  await shots('loja');
  await click('Comprar por 60 VC');
  await shots('confirmacao');
  await click('Confirmar compra');
  await expect(p.locator('.sv-wallet')).toHaveText('240 VC');
  await click('Salvar avatar');
  await expect(dialog()).toHaveCount(0);
  await home();
  await shots('kitnet');
  await p.mouse.move(700, 450);
  await p.mouse.wheel(0, 1800);
  await shots('apos-scroll');
  await click('Opções');
  await expect(button('Menos zoom')).toHaveCount(0);
  await click('Fechar painel');
  await click('Decorar');
  await click('Ampliar espaço');
  await expect(button('Confirmar expansão')).toBeDisabled();
  await shots('ampliar');
  await p.close();
  await stop();
  const user = await db.collection('users').findOne({ name: 'Yara' });
  assert.equal(user.wallet, 240);
  assert.deepEqual(user.owned, ['accessory:7']);
  assert.deepEqual(user.look, { ...chosen, accessory: 7 });
  console.log('OK • criação, cadastro, 10 categorias, compra, saldo e equipamento');
  // Fund one isolated fixture to exercise both upgrades through the same UI as the player.
  await db.collection('users').updateOne({ _id: user._id }, { $set: { wallet: 2300, xp: 300 } });
  await start();
  phone = await webkit.launch();
  await open(phone, true);
  await click('Já tenho conta');
  await identify();
  await click('Entrar na minha conta');
  await expect(button(/Editar perfil/)).toContainText('Yara');
  await click(/Editar perfil/);
  await field('accessory').click();
  await expect(style('accessory:7')).toHaveAttribute('aria-pressed', 'true');
  await shots('guarda-roupa-mobile');
  await click('Fechar painel');
  await button('Computador').waitFor();
  await shots('kitnet-mobile');
  for (const [tier, name] of [
    [2, 'varanda'],
    [3, 'loft'],
  ]) {
    await click('Decorar');
    await click('Ampliar espaço');
    await shots('ampliar-' + name);
    await click('Confirmar expansão');
    await expect(dialog()).toHaveCount(0);
    assert.equal((await db.collection('places').findOne({ kind: 'home' })).tier, tier);
    await wait(4200);
    await shots(name + '-mobile');
    await p.setViewportSize({ width: 1440, height: 900 });
    await shots(name);
    await p.setViewportSize({ width: 390, height: 844 });
  }
  assert.equal((await db.collection('users').findOne({ name: 'Yara' })).wallet, 250);
  assert.deepEqual(errors, []);
  console.log('OK • login WebKit, mochila equipada após reinício e expansão 6×6 → 8×8 → 11×10');
} finally {
  await phone?.close();
  await chrome?.close();
  await stop();
  if (dbName.startsWith('sv_test_closet_')) await db.dropDatabase();
  await client.close();
}
