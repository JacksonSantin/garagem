import { useEffect, useRef, useState } from 'react';
import type { Cena } from '../lib/carro3d';
import { PECAS, type Sistema } from '../data/pecas';
import { COR_HEX } from '../lib/estado';
import type { Cor } from '../lib/types';

export function Carro3D(props: {
  selecionada: string | null;
  sistema: Sistema;
  desmontado: boolean;
  estados: Record<string, { cor: Cor; motivo: string }>;
  lataria: boolean;
  onTocar: (id: string | null) => void;
}) {
  const { selecionada, sistema, desmontado, estados, lataria, onTocar } = props;
  const div = useRef<HTMLDivElement>(null);
  const camada = useRef<HTMLDivElement>(null);
  const visiveis = PECAS.filter((p) => sistema === 'Tudo' || p.sistema === sistema);
  // Sem registro mantém a cor natural da peça; texto para só repintar quando algo muda.
  const cores = JSON.stringify(Object.fromEntries(PECAS.filter((p) => estados[p.id].cor !== 'cinza').map((p) => [p.id, COR_HEX[estados[p.id].cor]])));
  const tocar = useRef(onTocar);
  tocar.current = onTocar;
  const [cena, setCena] = useState<Cena | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    let atual: Cena | null = null;
    // three.js só é carregado quando esta tela abre.
    import('../lib/carro3d')
      .then((m) => m.criarCena(div.current!, camada.current!, (id) => tocar.current(id)))
      .then((c) => {
        if (!vivo) return c.destruir();
        atual = c;
        setCena(c);
      })
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
      atual?.destruir();
    };
  }, []);

  useEffect(() => cena?.lataria(lataria), [cena, lataria]);
  useEffect(() => cena?.desmontar(desmontado), [cena, desmontado]);
  useEffect(() => cena?.filtrar(sistema === 'Tudo' ? null : PECAS.filter((p) => p.sistema === sistema).map((p) => p.id)), [cena, sistema]);
  useEffect(() => cena?.colorir(JSON.parse(cores)), [cena, cores]);
  useEffect(() => cena?.selecionar(selecionada), [cena, selecionada]);

  return (
    <div ref={div} className={`cena ${desmontado && !selecionada ? 'cena-alta' : ''}`} data-pronta={!!cena}>
      {!cena && <p className="empty">{erro ? 'O 3D não abriu neste aparelho. Use a lista de peças abaixo.' : 'Montando o carro…'}</p>}
      <div ref={camada} className="camada">
        <svg aria-hidden="true">
          {visiveis.map((p) => (
            <line key={p.id} data-linha={p.id} stroke={COR_HEX[estados[p.id].cor]} />
          ))}
        </svg>
        {visiveis.map((p) => (
          <button key={p.id} data-peca={p.id} className={`num ${estados[p.id].cor}`} aria-label={`${p.nome}: ${estados[p.id].motivo}`} onClick={() => onTocar(p.id)}>
            {PECAS.indexOf(p) + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
