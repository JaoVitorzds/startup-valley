// Teste integral de navegador em base temporária. Executar com node --import tsx tests/journey.mjs.
import 'dotenv/config';
import { chromium, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { MongoClient } from 'mongodb';
import { createServer } from 'vite';
import { brief, correct } from '../packages/content/jobs.ts';
import assert from 'node:assert/strict';

assert.match(process.env.MONGO_URI ?? '', /^mongodb:\/\/(localhost|127\.0\.0\.1):[0-9]+\//);
const speed = Number(process.env.SV_TEST_SPEED || 1);
assert(speed >= 1 && speed <= 100);
const run = randomUUID().replaceAll('-', '');
const dbName = 'sv_test_journey_' + run;
const dbClient = new MongoClient(process.env.MONGO_URI);
const db = dbClient.db(dbName);
const out = '.local/journey/' + run.slice(0, 8);
const origin = 'http://127.0.0.1:5174';
const server = 'http://127.0.0.1:2598';
const epoch = String(Date.now());
const log = [],
  pages = [],
  errors = [];
const video = process.env.SV_VIDEO === '1';
const starts = new Map();
// In video mode the driver pauses on these screens before acting again.
// Durations below are seconds of unmodified browser footage, relative to each screenshot.
const moments = {
  '02-avatar': [0.15, 2.7],
  '01-torre': [0.75, 2.2],
  '04-conversa': [0.15, 2.15],
  'ana-cafe': [1.6, 1.9],
  'ana-kitnet': [1.3, 1.4],
  'ana-cardapio': [0.15, 1.6],
  'ana-entrega': [0.4, 0.9],
  'ana-planta': [0.25, 1.3],
  'ana-posicao': [0.9, 1.1],
  'ana-movido': [0.25, 1.4],
  '10-fundacao': [0.25, 1.7],
  '13-oficina': [0.3, 1.8],
  '17-nina': [0.25, 1.8],
  '19-aplicativo': [0.4, 2.0],
  '21-projeto-em-dupla': [0.25, 2.0],
  '23-publicado': [0.25, 1.6],
  '25-lancamento': [0.25, 2.0],
  '26-vitrine': [0.25, 2.0],
  '27-visita': [0.25, 2.1],
};
const cuts = [];
const stamp = () => Math.round((Date.now() - Number(epoch)) / 10) / 100;
const note = (msg) => {
  log.push([stamp(), msg]);
  console.log(stamp(), msg);
};
const btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const click = (p, name) => btn(p, name).click();
const close = (p) => click(p, 'Fechar painel');
const wallet = (p, total) => expect(p.locator('.sv-wallet')).toHaveText(total + ' VC');
const ledger = (p, total, rep) =>
  expect(p.locator('.sv-ledger').first()).toHaveText(
    new RegExp('Caixa da empresa\\s*' + total + ' VC\\s*Reputação\\s*' + rep),
  );
const dialog = (p) => p.getByRole('dialog');
async function shot(p, name) {
  await p.waitForTimeout(240);
  await p.screenshot({ path: out + '/' + name + '.png' });
  note(name);
  if (video && moments[name]) {
    const [before, after] = moments[name];
    cuts.push({
      name,
      page: pages.indexOf(p),
      at: stamp() - starts.get(p) - before,
      duration: before + after,
    });
    await p.waitForTimeout((after + 0.2) * 1000);
  }
}
let app, vite, browser;
async function start() {
  app = spawn(process.execPath, ['--import', 'tsx', 'apps/server/index.ts'], {
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '2598',
      ORIGIN: origin,
      NODE_ENV: 'test',
      MONGO_DB: dbName,
      SV_TIME_SCALE: String(speed),
      SV_TEST_EPOCH: epoch,
      SV_FAST_WALK: speed > 1 && !video ? '1' : '0',
    },
    windowsHide: true,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  for (let i = 0; i < 90; i++) {
    if (app.exitCode !== null) throw Error('Servidor de teste encerrou');
    if (
      await fetch(server + '/ready')
        .then((r) => r.ok)
        .catch(() => false)
    )
      return;
    await wait(200);
  }
  throw Error('Servidor de teste indisponível');
}
async function stop() {
  if (app && app.exitCode === null && app.signalCode === null) {
    const done = once(app, 'exit');
    app.kill();
    await done;
  }
}
async function create(name, index) {
  const viewport = index === 1 ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const context = await browser.newContext({
    viewport,
    locale: 'pt-BR',
    isMobile: index === 1,
    hasTouch: index === 1,
    recordVideo: index === 0 || (video && index === 2) ? { dir: out, size: viewport } : undefined,
  });
  const startAt = stamp();
  const p = await context.newPage();
  starts.set(p, startAt);
  p.setDefaultTimeout(11000);
  pages.push(p);
  p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
  await p.goto(origin, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await btn(p, 'Entrar').waitFor({ timeout: 30000 });
  if (index === 0) {
    await p.waitForTimeout(1100);
    await shot(p, '01-torre');
  }
  await click(p, 'Entrar');
  await p.getByLabel('Nome de exibição').fill(name + (video ? ' Teste' : ''));
  for (const [field, choice] of [
    ['skin', index % 4],
    ['top', [0, 3, 1][index]],
    ['hair', [0, 2, 1][index]],
    ['color', [0, 3, 1][index]],
  ]) {
    await p.locator('[data-field="' + field + '"]').click();
    await p.locator('[data-style="' + field + ':' + choice + '"]').click();
  }
  await p.locator('[data-field="hair"]').click();
  if (index === 0) await shot(p, '02-avatar');
  await click(p, 'Jogar como visitante');
  await expect(dialog(p)).toHaveCount(0);
  if (index !== 2) {
    await click(p, 'Opções');
    await click(p, 'Vincular conta');
    if (!index) await shot(p, '03-vincular');
    await p.getByLabel('Usuário').fill('teste_' + index + '_' + run.slice(0, 10));
    await p.getByLabel('Senha').fill(randomBytes(16).toString('hex'));
    await click(p, 'Vincular minha conta');
    await expect(dialog(p)).toHaveCount(0);
    await expect(btn(p, /Editar perfil/)).toContainText(name);
    await wallet(p, 300);
  }
  return p;
}
async function travel(p, where) {
  await click(p, 'Elevador');
  const dest = p.locator('.sv-destination').filter({ hasText: where });
  await dest.waitFor();
  await dest.click();
  await expect(dialog(p)).toHaveCount(0);
}
async function finish(p, paired = false) {
  const button = btn(p, paired ? 'Publicar' : 'Entregar');
  await button.waitFor({ timeout: 90000 });
  await button.click();
  await expect(dialog(p)).toHaveCount(0);
}
async function tutorial(p, n) {
  await shot(p, n + '-salao');
  await click(p, 'Ir à barista');
  await btn(p, 'Pegar serviço').waitFor();
  await shot(p, n + '-cafe');
  await click(p, 'Pegar serviço');
  await expect(dialog(p)).toHaveCount(0);
  await travel(p, 'Meu apartamento');
  await btn(p, 'Computador').waitFor();
  await shot(p, n + '-kitnet');
  await click(p, 'Computador');
  await p.getByLabel(n === 'ana' ? 'Texto maior' : 'Fotos maiores').check();
  await shot(p, n + '-cardapio');
  await click(p, 'Começar trabalho');
  await expect(p.locator('.sv-job-status')).toBeVisible();
  await shot(p, n + '-trabalho');
  await finish(p);
  await wallet(p, 420);
  await shot(p, n + '-entrega');
  if (n === 'beto') {
    const toast = await p.locator('.sv-toast').boundingBox();
    const shortcut = await p.locator('.sv-shortcuts').boundingBox();
    assert(toast && shortcut && toast.y + toast.height < shortcut.y, 'Aviso encobre atalho');
  }
  await click(p, /Ver planta/);
  await shot(p, n + '-planta');
  await click(p, 'Comprar');
  await wallet(p, 385);
  await click(p, 'Minha mochila');
  await shot(p, n + '-mochila');
  await click(p, 'Posicionar');
  await btn(p, 'Girar').waitFor();
  await expect(btn(p, 'Colocar')).toBeEnabled();
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowUp', 'ArrowUp']) await p.keyboard.press(key);
  await expect(btn(p, 'Colocar')).toBeDisabled();
  await shot(p, n + '-bloqueio');
  await expect(p.locator('.sv-editerror')).toContainText('porta');
  await click(p, 'Girar');
  for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowDown'])
    await p.keyboard.press(key);
  await expect(btn(p, 'Colocar')).toBeEnabled();
  await shot(p, n + '-posicao');
  await click(p, 'Colocar');
  await btn(p, 'Decorar').waitFor();
  await shot(p, n + '-decorado');
  await click(p, 'Decorar');
  await p.locator('article').filter({ hasText: 'Costela-de-adão' }).getByText('Mover').click();
  await p.keyboard.press('ArrowDown');
  await click(p, 'Colocar');
  await btn(p, 'Decorar').waitFor();
  await shot(p, n + '-movido');
  await travel(p, 'Salão e café');
}
async function choose(p, kind, variant, role = 0) {
  const info = brief(kind, variant, role);
  const value = info.options.find((opt) => correct(kind, variant, role, opt));
  await p.getByLabel(value, { exact: true }).check();
}
async function contract(p, title) {
  await click(p, 'Posto');
  await p.locator('article').filter({ hasText: title }).getByText('Ver briefing').click();
}
async function partnership(a, b) {
  await click(a, 'Elevador');
  await click(a, /Abrir estúdio/);
  await a.getByLabel('Nome da empresa').fill('Ateliê Ipê');
  await a.getByLabel('Fundação').selectOption({ label: video ? 'Convidar Beto Teste' : 'Convidar Beto' });
  await shot(a, '10-fundacao');
  await click(a, 'Enviar convite de sociedade');
  await click(b, /1 convite/);
  await shot(b, '11-convite');
  await click(b, 'Aceitar');
  await btn(b, 'Equipe').waitFor();
  await shot(b, '12-sociedade');
  await close(a);
  await close(b);
  await Promise.all([a, b].map((p) => travel(p, 'Ateliê Ipê')));
  await btn(a, 'Posto').waitFor();
  await shot(a, '13-oficina');
  for (let i = 1; i < 3; i++) {
    await contract(a, 'Agenda da barbearia');
    await choose(a, 'agenda', i);
    await shot(a, '14-agenda-' + i);
    await click(a, 'Começar trabalho');
    await finish(a);
    await wallet(a, 385 + 100 * i);
  }
  await click(a, 'Mural');
  await ledger(a, 220, 30);
  await shot(a, '15-caixa');
  await click(a, 'Equipe');
  await a.locator('article').filter({ hasText: 'Nina' }).getByText('Propor contratação').click();
  await btn(a, 'Propostas (1)').waitFor();
  await click(b, 'Mural');
  await click(b, 'Propostas (1)');
  await shot(b, '16-proposta');
  await click(b, 'Aprovar');
  await ledger(b, 20, 30);
  await expect(a.locator('article').filter({ hasText: 'Nina' })).toContainText('Dispensar');
  await shot(a, '17-nina');
  await close(b);
  await close(a);
  await shot(a, '18-equipe');
  await contract(a, 'Lançar o app');
  await choose(a, 'dupla', 0);
  await a.getByLabel('Alocar funcionário').selectOption('nina');
  await a.getByLabel('Pessoa convidada').selectOption({ label: video ? 'Beto Teste' : 'Beto' });
  await a.getByLabel('Exibir o lançamento no salão').check();
  await shot(a, '19-aplicativo');
  await click(a, 'Convidar para o projeto');
  await click(b, /1 convite/);
  await click(b, 'Aceitar');
  await click(b, 'Posto');
  await choose(b, 'dupla', 0, 1);
  await shot(b, '20-teste');
  await click(b, 'Enviar contribuição');
  await expect(a.locator('.sv-job-status')).toContainText('2/2 contribuições');
  await shot(a, '21-contribuicoes');
  await close(a);
  await shot(a, '21-projeto-em-dupla');
  // A queda do processo derruba as conexões HTTP/WS do jogo, sem encerrar Chromium.
  await stop();
  await a.locator('.sv-network').waitFor();
  await shot(a, '21-reconexao');
  await start();
  await Promise.all(pages.map((p) => p.locator('.sv-network').waitFor({ state: 'hidden', timeout: 24000 })));
  await close(b);
  await Promise.all([a, b].map((p) => click(p, 'Posto')));
  for (const p of [a, b])
    await expect(p.locator('.sv-job-status')).toContainText('2/2 contribuições', { timeout: 12000 });
  await shot(a, '21-retomada');
  await finish(a, true);
  await expect(b.locator('.sv-job-status')).toContainText('1/2 publicações');
  await shot(b, '22-publicacao-parcial');
  await finish(b, true);
  await wallet(a, 745);
  await wallet(b, 545);
  await click(a, 'Mural');
  await ledger(a, 300, 65);
  await a.getByLabel('Visibilidade').selectOption('open');
  await a.getByText('A sala aparece no diretório de visitas.').waitFor();
  await shot(a, '23-publicado');
  await click(a, 'Portfólio');
  await shot(a, '24-portfolio');
  await close(a);
}
async function visit(v) {
  await click(v, 'Pular orientação');
  await shot(v, '25-lancamento');
  await v.mouse.click(464, 543);
  await btn(v, 'Visitar estúdio').waitFor();
  await shot(v, '26-vitrine');
  await click(v, 'Visitar estúdio');
  await btn(v, 'Mural').waitFor();
  await shot(v, '27-visita');
  await click(v, 'Decorar');
  await expect(dialog(v)).toContainText('Somente quem administra');
  await shot(v, '28-sem-permissao');
  await close(v);
  await click(v, 'Mural');
  await expect(dialog(v)).toContainText('mural financeiro');
  await shot(v, '29-privacidade');
  await close(v);
}
async function journey() {
  await mkdir(out, { recursive: true });
  note('Saída ' + out + ', velocidade ' + speed + 'x');
  await dbClient.connect();
  await start();
  process.env.PORT = '2598';
  vite = await createServer({
    cacheDir: '.local/vite-journey',
    server: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
      hmr: false,
      watch: { ignored: ['**/.local/**'] },
    },
  });
  await vite.listen();
  browser = await chromium.launch();
  const a = await create('Ana', 0),
    b = await create('Beto', 1),
    v = await create('Vivi', 2);
  await click(a, 'Falar');
  await a.locator('#sv-message').fill('Bora criar um app?');
  await click(a, 'Enviar');
  await close(a);
  await expect(b.locator('.bubble')).toContainText('Bora criar um app?');
  await click(b, 'Falar');
  await b.locator('#sv-message').fill('ação, café, amanhã');
  await shot(b, '04-chat-mobile');
  await click(b, 'Enviar');
  await expect(b.locator('.sv-chatlog')).toContainText('ação, café, amanhã');
  await close(b);
  await expect(a.locator('#speech')).toContainText('ação, café, amanhã');
  await shot(a, '04-conversa');
  await Promise.all([tutorial(a, 'ana'), tutorial(b, 'beto')]);
  const homes = await db.collection('places').find({ kind: 'home' }).toArray();
  assert.equal(
    homes.filter((r) =>
      r.items.some((i) => i.kind === 'planta' && i.x === 2 && i.y === 4 && i.rot === 1 && i.v === 3),
    ).length,
    2,
  );
  await partnership(a, b);
  await visit(v);
  const company = await db.collection('companies').findOne({ name: 'Ateliê Ipê' });
  assert.equal(company.cash, 300);
  assert.equal(company.rep, 65);
  assert.deepEqual(company.staff, ['nina']);
  assert.equal(company.members.length, 2);
  assert.equal(await db.collection('posters').countDocuments({}), 1);
  assert.deepEqual(errors, []);
  note('OK • conversa, contas, dois tutoriais, duas plantas movidas, sociedade, Nina, produto e visita');
}
try {
  await journey();
} catch (e) {
  for (const [i, p] of pages.entries()) {
    if (p.isClosed()) continue;
    console.log('Página ' + i, (await p.locator('body').innerText()).slice(-650));
    await shot(p, 'falha-' + i);
  }
  console.log(errors);
  throw e;
} finally {
  await writeFile(
    out + '/etapas.json',
    JSON.stringify({ log, errors, browser: browser?.version(), speed }, null, 2),
  );
  for (const p of pages) await p.context().close();
  if (pages[0]?.video()) await pages[0].video().saveAs(out + '/jornada.webm');
  if (video && pages[2]?.video()) await pages[2].video().saveAs(out + '/visita.webm');
  if (video) await writeFile(out + '/cortes.json', JSON.stringify(cuts, null, 2));
  await browser?.close();
  await vite?.close();
  await stop();
  if (dbName === 'sv_test_journey_' + run) await db.dropDatabase();
  await dbClient.close();
}
