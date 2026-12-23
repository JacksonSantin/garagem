// Manual em PDF lido do site da montadora; depois da primeira vez fica no cache do app e abre sem internet.
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import openjpeg from 'pdfjs-dist/wasm/openjpeg.wasm?url';
import qcms from 'pdfjs-dist/wasm/qcms_bg.wasm?url';

GlobalWorkerOptions.workerSrc = worker;
const WASM: Record<string, string> = { 'openjpeg.wasm': openjpeg, 'qcms_bg.wasm': qcms };

/** O pdf.js pede os arquivos por nome; o Vite muda o nome no build. */
class Decodificadores {
  async fetch({ filename }: { filename: string }) {
    if (!WASM[filename]) throw new Error(`Decodificador ausente: ${filename}`);
    return new Uint8Array(await (await fetch(WASM[filename])).arrayBuffer());
  }
}

/** Lê o arquivo inteiro: neste PDF o pdf.js precisa passar por todas as páginas até para abrir a primeira. */
async function baixar(url: string): Promise<ArrayBuffer> {
  // Sem cache (navegador antigo, sem espaço) o manual ainda abre, só que pela internet.
  const cache = await caches.open('manuais').catch(() => null);
  const guardado = await cache?.match(url);
  if (guardado) return guardado.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Manual indisponível: HTTP ${r.status}`);
  const dados = await r.arrayBuffer();
  await cache?.put(url, new Response(dados)).catch(() => undefined);
  return dados;
}

export async function abrirManual(url: string): Promise<PDFDocumentLoadingTask> {
  return getDocument({ data: await baixar(url), BinaryDataFactory: Decodificadores });
}
