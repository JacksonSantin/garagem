// Smoke E2E no build de produção: registra dados, passa pelas telas e salva screenshots.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4174 } });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
