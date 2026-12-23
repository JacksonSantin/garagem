import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { ManualPdf } from '../data/modelos';

const ZOOMS = [1, 1.5, 2, 3];

/** Leitor em tela cheia. `pagina` é a do PDF; na tela aparece a numeração impressa, a mesma do índice remissivo. */
export function Manual({ manual, onClose }: { manual: ManualPdf; onClose: () => void }) {
  const { titulo, url, capa, capitulos } = manual;
  const dialogo = useRef<HTMLDialogElement>(null);
  const folha = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pagina, setPagina] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [estado, setEstado] = useState<'abrindo' | 'pronto' | 'erro'>('abrindo');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal();
  }, []);

  useEffect(() => {
    let vivo = true;
    let tarefa: PDFDocumentLoadingTask | null = null;
    const falhar = () => vivo && setEstado('erro');
    setDoc(null);
    setEstado('abrindo');
    // pdf.js só é carregado quando o manual abre.
    import('../lib/manual')
      .then((m) => m.abrirManual(url))
      .then((t) => {
        tarefa = t;
        if (!vivo) return void t.destroy();
        return t.promise.then((d) => vivo && setDoc(d));
      })
      .catch(falhar);
    return () => {
      vivo = false;
      void tarefa?.destroy();
    };
  }, [url, tentativa]);

  useEffect(() => {
    if (!doc) return;
    let vivo = true;
    let parar = () => {};
    setEstado('abrindo');
    doc
      .getPage(pagina)
      .then((p) => {
        if (!vivo) return;
        const largura = folha.current!.clientWidth * zoom;
        const nitidez = Math.min(devicePixelRatio, 2);
        const viewport = p.getViewport({ scale: (largura / p.getViewport({ scale: 1 }).width) * nitidez });
        // Desenha fora da tela: trocar de página no meio não mistura as duas.
        const novo = document.createElement('canvas');
        novo.width = viewport.width;
        novo.height = viewport.height;
        const desenho = p.render({ canvas: novo, viewport });
        parar = () => desenho.cancel();
        return desenho.promise.then(() => {
          const c = canvas.current;
          if (!vivo || !c) return;
          c.width = novo.width;
          c.height = novo.height;
          c.style.width = `${largura}px`;
          c.getContext('2d')!.drawImage(novo, 0, 0);
          setEstado('pronto');
        });
      })
      .catch(() => vivo && setEstado('erro'));
    return () => {
      vivo = false;
      parar();
    };
  }, [doc, pagina, zoom]);

  const total = doc?.numPages ?? 1;
  const ir = (p: number) => {
    setPagina(Math.min(total, Math.max(1, p)));
    folha.current?.scrollTo(0, 0);
  };
  const impressa = pagina - capa;

  return (
    <dialog ref={dialogo} className="manual" onClose={onClose} aria-label={titulo}>
      <div className="row between">
        <h2>{titulo}</h2>
        <button className="icon" onClick={onClose} aria-label="Fechar manual">
          <X size={18} />
        </button>
      </div>
      <select aria-label="Ir para o capítulo" disabled={!doc} value="" onChange={(e) => ir(Number(e.target.value) + capa)}>
        <option value="" disabled>
          Ir para o capítulo…
        </option>
        {capitulos.map(([nome, p]) => (
          <option key={nome} value={p}>
            {nome} · {p}
          </option>
        ))}
      </select>
      <div ref={folha} className="folha" aria-busy={estado === 'abrindo'}>
        {estado === 'erro' ? (
          <div className="empty">
            <p>Não deu para abrir o manual. Na primeira vez ele vem do site da montadora e precisa de internet.</p>
            <button className="btn" onClick={() => setTentativa(tentativa + 1)}>
              Tentar de novo
            </button>
          </div>
        ) : (
          <canvas ref={canvas} role="img" aria-label={`Página ${impressa} do manual`} />
        )}
        {estado === 'abrindo' && <p className="folha-aviso" role="status">{doc ? 'Abrindo página…' : 'Abrindo o manual… na primeira vez são 13 MB.'}</p>}
      </div>
      <div className="row between">
        <button className="icon" disabled={!doc || pagina === 1} onClick={() => ir(pagina - 1)} aria-label="Página anterior">
          <ChevronLeft size={20} />
        </button>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const p = Number(new FormData(e.currentTarget).get('pagina'));
            if (p) ir(p + capa);
          }}
        >
          {/* As primeiras folhas não têm número impresso. */}
          <input key={pagina} name="pagina" type="number" inputMode="numeric" aria-label="Página" placeholder="Capa" disabled={!doc} defaultValue={impressa > 0 ? impressa : ''} />
          <small>de {doc ? total - capa : '…'}</small>
        </form>
        <button className="icon" disabled={!doc} onClick={() => setZoom(ZOOMS[(ZOOMS.indexOf(zoom) + 1) % ZOOMS.length])} aria-label={`Zoom: ${zoom}x`}>
          <ZoomIn size={18} />
        </button>
        <button className="icon" disabled={!doc || pagina === total} onClick={() => ir(pagina + 1)} aria-label="Próxima página">
          <ChevronRight size={20} />
        </button>
      </div>
    </dialog>
  );
}
