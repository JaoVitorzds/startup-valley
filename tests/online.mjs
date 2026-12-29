import { chromium, webkit, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const base = process.env.BASE;
if (!base?.startsWith('https://')) throw Error('Defina BASE com um ambiente de teste HTTPS autorizado.');
const out = '.local/online/';
mkdirSync(out, { recursive: true });
const browsers = await Promise.all([chromium.launch(), webkit.launch()]);
const btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' });
const click = (p, name) => btn(p, name).click();
const sockets = new Set(),
  errors = [];
const snap = async (p, name) => {
  await p.waitForTimeout(420);
  await p.screenshot({ path: out + name + '.png' });
};
async function enter(browser, index) {
  const p = await browser.newPage({
    viewport: index ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: !!index,
    isMobile: !!index,
    locale: 'pt-BR',
  });
  p.on('websocket', (ws) => {
    if (ws.url().startsWith('wss:')) sockets.add(index);
  });
  p.on('pageerror', (e) => errors.push(e.name));
  p.setDefaultTimeout(22000);
  await p.goto(base, { timeout: 90000 });
  await snap(p, 'entrada' + index);
  await click(p, 'Entrar');
  await click(p, /Editar perfil/);
  await p.getByLabel('Nome de exibição').fill(index ? 'Sol Teste' : 'Lia Teste');
  if (index) await p.locator('.sv-profile-options select').nth(1).selectOption('2');
  await click(p, 'Salvar avatar');
  await expect(p.getByRole('dialog')).toHaveCount(0);
  return p;
}
try {
  const [a, b] = await Promise.all(browsers.map(enter));
  console.log('Entraram Chromium e WebKit', sockets.size);
  await snap(a, 'salao');
  await click(a, 'Falar');
  await a.locator('#sv-message').fill('O café já abriu?');
  await click(a, 'Enviar');
  await expect(b.locator('#speech')).toContainText('O café já abriu?', { timeout: 6000 });
  await snap(b, 'chat-mobile');
  await a.keyboard.press('Escape');
  console.log('Mensagem recebida');
  await click(a, 'Ir à barista');
  await click(a, 'Pegar serviço');
  await expect(a.getByRole('dialog')).toHaveCount(0);
  await click(a, 'Elevador');
  await a.locator('.sv-destination').filter({ hasText: 'Meu apartamento' }).click();
  await btn(a, 'Computador').waitFor();
  await snap(a, 'kitnet');
  await click(a, 'Computador');
  await a.getByLabel('Texto maior').check();
  await click(a, 'Começar trabalho');
  await btn(a, 'Entregar').waitFor({ timeout: 48000 });
  await click(a, 'Entregar');
  await expect(a.getByRole('dialog')).toHaveCount(0);
  await expect(a.locator('.sv-wallet')).toHaveText('420 VC');
  await click(a, /Ver planta/);
  await click(a, 'Comprar');
  await expect(a.locator('.sv-wallet')).toHaveText('385 VC');
  await click(a, 'Minha mochila');
  await click(a, 'Posicionar');
  await click(a, 'Girar');
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowDown'])
    await a.keyboard.press(k);
  await click(a, 'Colocar');
  await btn(a, 'Decorar').waitFor();
  await snap(a, 'planta');
  await a.reload();
  await click(a, 'Entrar');
  await expect(a.locator('.sv-wallet')).toHaveText('385 VC', { timeout: 18000 });
  await click(a, 'Decorar');
  await expect(a.getByRole('dialog')).toContainText('Costela-de-adão');
  console.log('Entrega + compra + móvel girado persistiram ao recarregar', errors);
} catch (err) {
  for (const [i, browser] of browsers.entries()) {
    const page = browser.contexts()[0]?.pages()[0];
    if (page) await snap(page, 'erro' + i);
  }
  throw err;
} finally {
  await Promise.all(browsers.map((b) => b.close()));
}
