import { useEffect, useRef, useState } from 'react';
import type { Cena } from '../lib/carro3d';
import { PECAS, type Sistema } from '../data/pecas';

export function Carro3D(props: {
  selecionada: string | null;
  sistema: Sistema;
  abertura: number;
  lataria: boolean;
  onTocar: (id: string | null) => void;
}) {
  const { selecionada, sistema, abertura, lataria, onTocar } = props;
  const div = useRef<HTMLDivElement>(null);
  const tocar = useRef(onTocar);
  tocar.current = onTocar;
  const [cena, setCena] = useState<Cena | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    let atual: Cena | null = null;
    // three.js só é carregado quando esta tela abre.
    import('../lib/carro3d')
      .then((m) => m.criarCena(div.current!, (id) => tocar.current(id)))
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
  useEffect(() => cena?.desmontar(abertura), [cena, abertura]);
  useEffect(() => cena?.filtrar(sistema === 'Tudo' ? null : PECAS.filter((p) => p.sistema === sistema).map((p) => p.id)), [cena, sistema]);
  useEffect(() => cena?.selecionar(selecionada), [cena, selecionada]);

  return (
    <div ref={div} className="cena" data-pronta={!!cena}>
      {!cena && <p className="empty">{erro ? 'O 3D não abriu neste aparelho. Use a lista de peças abaixo.' : 'Montando o carro…'}</p>}
    </div>
  );
}
