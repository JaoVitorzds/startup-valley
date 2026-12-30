import { chromium } from '@playwright/test';
import fs from 'node:fs';
const b = await chromium.launch(),
  out = process.env.OUT || '.local/',
  viewport = { width: 1440, height: 900 };
fs.mkdirSync(out, { recursive: true });
const c = await b.newContext({ viewport, recordVideo: { dir: out, size: viewport } }),
  p = await c.newPage();
p.on('pageerror', (e) => console.log(e.message));
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 125));
});
p.setDefaultTimeout(9000);
const pic = async (name) => {
  await p.waitForTimeout(450);
  console.log(name, (await p.locator('body').innerText()).slice(-185));
  await p.screenshot({ path: out + name + '.png' });
};
try {
  await p.goto(process.env.BASE || 'http://127.0.0.1:5173');
  await p.getByRole('button', { name: 'Entrar', exact: true }).click();
  await p.getByLabel('Nome de exibição').fill('Jade');
  await p.getByRole('button', { name: 'Jogar como visitante' }).click();
  await p.waitForTimeout(1100);
  await pic('salao');
  await p
    .getByRole('button', { name: 'Pular orientação' })
    .click({ timeout: 1000 })
    .catch(() => {});
  await p.mouse.click(325, 712);
  await p.waitForTimeout(2380);
  await pic('sofa');
  await p.keyboard.press('Enter');
  await p.locator('#sv-message').fill('Bora criar um app?');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Escape');
  await pic('conversa');
  await p.mouse.click(1150, 390);
  await p.getByText('Pegar serviço').waitFor();
  await pic('barista');
  await p.getByText('Pegar serviço').click();
  await p.getByRole('button', { name: 'Elevador', exact: true }).click();
  await p.getByText('Visitar', { exact: true }).first().waitFor();
  await pic('elevador');
} finally {
  await c.close();
  await p.video().saveAs(out + 'rota.webm');
  await b.close();
}
