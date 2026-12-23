import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronRight, Eye, EyeOff, X } from 'lucide-react';
import { Carro3D } from '../components/Carro3D';
import { Calibragem } from '../components/Calibragem';
import { Form } from '../components/ui';
import { camposManutencao } from './Carro';
import { atual, useGaragem } from '../lib/store';
import { dataFmt, kmFmt, money } from '../lib/calc';
import { modeloDe } from '../data/modelos';
import { PECAS, SISTEMAS, type Sistema } from '../data/pecas';
import type { Manutencao } from '../lib/types';

const ACOES = [['Troquei', 'Troca'], ['Consertei', 'Conserto'], ['Verifiquei', 'Verificação']] as const;

export function PecasScreen() {
  const s = useGaragem();
  const [id, setId] = useState<string | null>(null);
  const [sistema, setSistema] = useState<Sistema>('Tudo');
  const [abertura, setAbertura] = useState(0);
  const [lataria, setLataria] = useState(false);
  const [edit, setEdit] = useState<Partial<Manutencao> | null>(null);
  const topo = useRef<HTMLDivElement>(null);

  const peca = PECAS.find((p) => p.id === id);
  const modelo = modeloDe(s.carro);
  const feitos = (pecaId: string) => s.manutencoes.filter((m) => m.peca === pecaId).sort((a, b) => b.data.localeCompare(a.data));
  const problemas = modelo.problemas.filter((p) => p.peca === id);
  const alerta = modelo.alerta && !s.carro.airbagOk && modelo.alerta.peca === id ? modelo.alerta : null;

  useEffect(() => {
    if (id) topo.current?.scrollIntoView({ block: 'start' });
  }, [id]);

  return (
    <>
      <div ref={topo} className="palco">
        <Carro3D selecionada={id} sistema={sistema} abertura={abertura} lataria={lataria} onTocar={setId} />
        <button className="icon palco-olho" onClick={() => setLataria(!lataria)} aria-pressed={lataria} aria-label={lataria ? 'Ver por dentro' : 'Mostrar a lataria'}>
          {lataria ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
        {!id && <small className="palco-dica">Arraste para girar · toque em uma peça</small>}
        <label className="palco-abrir">
          Desmontar
          <input type="range" min="0" max="1" step="0.01" value={abertura} onChange={(e) => setAbertura(Number(e.target.value))} />
        </label>
      </div>

      <div className="rolagem" role="group" aria-label="Filtrar por sistema">
        {SISTEMAS.map((x) => (
          <button
            key={x}
            className={`pill ${x === sistema ? '' : 'pill-off'}`}
            aria-pressed={x === sistema}
            onClick={() => {
              setSistema(x);
              setId(null);
            }}
          >
            {x}
          </button>
        ))}
      </div>

      {peca ? (
        <section className="card painel" aria-label={peca.nome}>
          <div className="row between">
            <h2>{peca.nome}</h2>
            <button className="icon" onClick={() => setId(null)} aria-label="Fechar peça">
              <X size={18} />
            </button>
          </div>
          <p className="muted">{peca.oque}</p>
          {alerta && (
            <div className="notice notice-warn">
              <AlertTriangle size={17} />
              <span>
                <b>{alerta.titulo}.</b> {alerta.texto}
              </span>
            </div>
          )}
          {id === 'pneus' && <Calibragem />}
          <div className="row acoes">
            {ACOES.map(([rotulo, verbo]) => (
              <button key={rotulo} className="btn" onClick={() => setEdit({ peca: peca.id, titulo: `${verbo}: ${peca.nome}`, km: s.carro.km })}>
                {rotulo}
              </button>
            ))}
          </div>
          <h3>Histórico</h3>
          {feitos(peca.id).map((m) => (
            <button key={m.id} className="linha" onClick={() => setEdit(m)}>
              <span>{m.titulo}</span>
              <small>{[dataFmt(m.data), m.km ? kmFmt(m.km) : '', m.valor ? money(m.valor) : ''].filter(Boolean).join(' · ')}</small>
            </button>
          ))}
          {!feitos(peca.id).length && <p className="muted">Nada registrado nesta peça.</p>}
          {problemas.length > 0 && <h3>Defeitos conhecidos no modelo</h3>}
          {problemas.map((p) => (
            <details key={p.titulo}>
              <summary>
                {p.titulo}
                <small className="purple">{p.km}</small>
              </summary>
              <p>{p.sintoma}</p>
              <p>{p.solucao}</p>
            </details>
          ))}
        </section>
      ) : (
        PECAS.filter((p) => sistema === 'Tudo' || p.sistema === sistema).map((p) => {
          const ultimo = feitos(p.id)[0];
          return (
            <button key={p.id} className="card row between peca" onClick={() => setId(p.id)}>
              <span className="item">
                <strong>{p.nome}</strong>
                <small className={ultimo ? 'green' : ''}>{ultimo ? `${ultimo.titulo.split(':')[0]} em ${dataFmt(ultimo.data)}` : 'Sem registro'}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          );
        })
      )}

      {edit && (
        <Form<Manutencao>
          title={edit.id ? 'Editar serviço' : 'Registrar serviço'}
          campos={camposManutencao}
          item={edit}
          onSave={(m) => {
            s.salvar('manutencoes', m);
            if (m.km > s.carro.km) s.set({ carro: { ...atual().carro, km: m.km } });
          }}
          onDelete={(x) => s.remover('manutencoes', x)}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
