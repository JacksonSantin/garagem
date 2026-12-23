// Smoke E2E no build de produção: registra dados, passa pelas telas e salva screenshots.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4174 } });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => {
    const scroll = window.scrollTo.bind(window);
    window.scrollTo = (...a) => (scroll(...a), Promise.resolve());
  });
  await mkdir('test-results', { recursive: true });
  const shot = (n) => page.screenshot({ path: `test-results/${n}.png` });
  const nav = (n) => page.locator('nav').getByRole('button', { name: n }).click();
  const salvar = () => page.getByRole('button', { name: 'Salvar' }).click();

  await page.goto('http://localhost:4174');
  await page.getByRole('button', { name: /informe o km/ }).click();
  await page.getByLabel('Km atual').fill('84500');
  await salvar();
  await page.getByRole('button', { name: 'Novo' }).click();
  await page.getByLabel('O que foi feito').fill('Troca de óleo e filtro');
  await page.getByLabel('Km', { exact: true }).fill('84000');
  await page.getByLabel('Valor (R$)').fill('320');
  await salvar();
  await page.getByText('Troca de óleo e filtro').waitFor();
  await shot('carro');

  await nav('Peças 3D');
  await page.locator('.cena[data-pronta=true] canvas').waitFor();
  await page.waitForTimeout(1500);
  await shot('3d');
  // Toca na roda dianteira, em primeiro plano na vista inicial.
  const box = await page.locator('.cena canvas').boundingBox();
  await page.mouse.click(box.x + box.width * 0.61, box.y + box.height * 0.66);
  await page.getByRole('button', { name: 'Fechar peça' }).click();
  await page.getByLabel('Mostrar a lataria').click();
  await page.waitForTimeout(1500);
  await shot('3d-lataria');
  await page.getByLabel('Ver por dentro').click();
  await page.getByRole('button', { name: 'Desmontar o carro' }).click();
  await page.waitForTimeout(3500);
  await shot('3d-desmontado');
  // Pelo número da vista explodida: marca uma peça e confere a cor.
  await page.locator('[data-peca=bateria]').click();
  await page.getByRole('button', { name: 'Precisa trocar' }).click();
  await page.getByText('Você marcou: precisa de troca').waitFor();
  await page.waitForTimeout(1200);
  await shot('3d-marcada');
  await page.getByRole('button', { name: 'Fechar peça' }).click();
  await page.locator('[data-peca=bateria].vermelho').waitFor();
  await page.getByRole('button', { name: 'Montar o carro' }).click();
  await page.locator('.peca', { hasText: 'Pastilhas dianteiras' }).click();
  await page.getByRole('button', { name: 'Troquei' }).click();
  await salvar();
  await page.locator('.linha', { hasText: 'Troca: Pastilhas dianteiras' }).waitFor();
  await page.waitForTimeout(1500);
  await shot('3d-peca');
  await page.getByRole('button', { name: 'Fechar peça' }).click();
  await page.locator('.peca', { hasText: 'Pneus' }).click();
  await page.getByRole('button', { name: 'Registrar calibragem' }).click();
  for (const r of ['Diant. esquerda', 'Diant. direita', 'Tras. esquerda', 'Tras. direita']) await page.getByLabel(r).fill('30');
  await shot('calibragem');
  await salvar();
  await page.getByText('Última calibragem').waitFor();
  await page.waitForTimeout(1500);
  await shot('pneus');

  await nav('Revisão');
  await page.locator('.check').first().click();
  await shot('revisao');
  await page.getByRole('button', { name: 'Concluir revisão' }).click();
  await page.getByText('Desfazer').waitFor();

  await nav('Problemas');
  await page.locator('summary').first().click();
  await shot('problemas');
  await nav('Gastos');
  await page.getByText('R$ 320,00').first().waitFor();
  await shot('gastos');
  await nav('Mais');
  await shot('mais');
  // Lê o manual do site da VW: fora do CI, para uma queda do site não travar o build.
  if (!process.env.CI) {
    await page.getByRole('button', { name: 'Manual do up! 2015' }).click();
    await page.locator('.folha[aria-busy=false] canvas').waitFor({ timeout: 30000 });
    await page.getByLabel('Ir para o capítulo').selectOption('199');
    await page.locator('.folha[aria-busy=true]').waitFor();
    await page.locator('.folha[aria-busy=false] canvas').waitFor({ timeout: 30000 });
    assert.equal(await page.getByLabel('Página', { exact: true }).inputValue(), '199');
    await shot('manual');
    await page.getByLabel('Fechar manual').click();
  }
  await page.getByRole('button', { name: 'Histórico para venda' }).click();
  await page.getByAltText('Prévia do histórico do veículo').waitFor();
  await shot('compartilhar');

  await nav('Mais');
  await page.getByRole('button', { name: 'Novo' }).click();
  await page.getByLabel('Carro (marca e modelo)').fill('Fiat Argo');
  await page.getByLabel('Ano', { exact: true }).fill('2020');
  await salvar();
  await nav('Meu Carro');
  await page.getByText('Nada registrado ainda.').waitFor();
  await shot('dois-carros');
  await page.getByRole('button', { name: /up! take/ }).click();

  await page.reload();
  await page.getByText('Troca de óleo e filtro').waitFor();
  assert.deepEqual(errors, []);
  console.log('E2E ok');
} finally {
  await browser.close();
  await server.close();
}
