import { chromium, webkit } from '@playwright/test';
import fs from 'node:fs';
const b = await (process.env.WEBKIT ? webkit : chromium).launch(),
  out = process.env.OUT || '.local/shots/';
fs.mkdirSync(out, { recursive: true });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(12500);
p.on('pageerror', (e) => console.log(e.message));
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 140));
});
const button = (name) => p.getByRole('button', { name, exact: typeof name === 'string' });
async function panel(name, ...steps) {
  for (const label of steps) await button(label).click();
  await p.getByRole('dialog').waitFor();
  await p.waitForTimeout(410);
  await p.screenshot({ path: out + name + '.png' });
  await button('Fechar painel').click();
}
async function shots(scene) {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [360, 800],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(540);
    await p.screenshot({ path: out + scene + '-' + width + '.png' });
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  console.log(scene, (await p.locator('body').innerText()).slice(0, 100));
}
try {
  await p.goto(process.env.BASE || 'http://127.0.0.1:5173');
  await button('Entrar').waitFor();
  await shots('torre');
  await panel('login', 'Já tenho conta');
  await button('Entrar').click();
  await p.getByLabel('Nome de exibição').fill('Jade');
  for (const [field, c] of [
    ['hair', 7],
    ['top', 6],
    ['pants', 7],
    ['glasses', 2],
    ['shoes', 1],
    ['hat', 3],
  ]) {
    await p.locator('[data-field="' + field + '"]').click();
    await p.locator('[data-style="' + field + ':' + c + '"]').click();
  }
  await p.locator('[data-field="hair"]').click();
  await shots('criador');
  await button('Jogar como visitante').click();
  await button('Elevador').waitFor();
  await shots('salao');
  await panel('opcoes', 'Opções');
  await panel('vizinhos', 'Opções', 'Vizinhança');
  await panel('sair', 'Opções', 'Sair');
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(450);
  await p.screenshot({ path: out + 'paisagem.png' });
  await p.setViewportSize({ width: 1440, height: 900 });
  await button('Elevador').click();
  await button(/Meu apartamento/).waitFor();
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + 'elevador.png' });
  await button(/Meu apartamento/).click();
  await button('Computador').waitFor();
  await shots('ape');
  await panel('decorar', 'Decorar');
  await panel('loja', 'Decorar', 'Loja de móveis');
  await panel('ampliar', 'Decorar', 'Ampliar espaço');
  await button('Elevador').click();
  await button(/Abrir estúdio/).click();
  await p.getByLabel('Nome da empresa').fill('Estúdio Ipê');
  await button('Fundar empresa').click();
  await button(/Estúdio Ipê/).click();
  await button('Mural').waitFor();
  await p.waitForTimeout(1900);
  await shots('estudio');
  await panel('trabalhos', 'Posto');
  await panel('mural', 'Mural');
} finally {
  await b.close();
}
