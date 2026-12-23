import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronRight, Combine, Eye, EyeOff, Pencil, Split, X } from 'lucide-react';
import { Carro3D } from '../components/Carro3D';
import { Calibragem } from '../components/Calibragem';
import { Form } from '../components/ui';
import { camposManutencao } from './Carro';
import { registrarServico, useGaragem } from '../lib/store';
import { COR_HEX, estadoPeca, prazoDe } from '../lib/estado';
import { dataFmt, kmFmt, money } from '../lib/calc';
import { modeloDe } from '../data/modelos';
import { PECAS, SISTEMAS, type Sistema } from '../data/pecas';
import type { Cor, Manutencao, Prazo } from '../lib/types';

const ACOES = [['Troquei', 'Troca'], ['Consertei', 'Conserto'], ['Verifiquei', 'Verificação']] as const;

const MARCAS = [['amarelo', 'Atenção'], ['vermelho', 'Precisa trocar']] as const;
const LEGENDA: Record<Cor, string> = { verde: 'em dia', amarelo: 'atenção', vermelho: 'trocar', cinza: 'sem registro' };

export function PecasScreen() {
  const s = useGaragem();
  const [id, setId] = useState<string | null>(null);
  const [sistema, setSistema] = useState<Sistema>('Tudo');
  const [desmontado, setDesmontado] = useState(false);
  const [editPrazo, setEditPrazo] = useState(false);
  const [lataria, setLataria] = useState(false);
  const [edit, setEdit] = useState<Partial<Manutencao> | null>(null);
  const topo = useRef<HTMLDivElement>(null);

  const peca = PECAS.find((p) => p.id === id);
  const modelo = modeloDe(s.carro);
  const feitos = (pecaId: string) => s.manutencoes.filter((m) => m.peca === pecaId).sort((a, b) => b.data.localeCompare(a.data));
  const estados = Object.fromEntries(PECAS.map((p) => [p.id, estadoPeca(s, p.id)]));
  const conta = (c: Cor) => PECAS.filter((p) => estados[p.id].cor === c).length;
  const prazo = id ? prazoDe(s, id) : null;
  const problemas = modelo.problemas.filter((p) => p.peca === id);
  const alerta = modelo.alerta && !s.carro.airbagOk && modelo.alerta.peca === id ? modelo.alerta : null;

  useEffect(() => {
    if (id) topo.current?.scrollIntoView({ block: 'start' });
  }, [id]);

  return (
    <>
      <div ref={topo} className="palco">
        <Carro3D selecionada={id} sistema={sistema} desmontado={desmontado} estados={estados} lataria={lataria} onTocar={setId} />
        {!desmontado && <button className="icon palco-olho" onClick={() => setLataria(!lataria)} aria-pressed={lataria} aria-label={lataria ? 'Ver por dentro' : 'Mostrar a lataria'}>
          {lataria ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>}
        {!id && !desmontado && <small className="palco-dica">Arraste para girar · toque em uma peça</small>}
        <div className="palco-pe">
          <div className="legenda">
            {(Object.keys(LEGENDA) as Cor[]).map((c) => (
              <span key={c}>
                <b className="dot" style={{ background: COR_HEX[c] }} /> {conta(c)} {LEGENDA[c]}
              </span>
            ))}
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              setDesmontado(!desmontado);
              setLataria(false);
              setId(null);
            }}
          >
            {desmontado ? <Combine size={17} /> : <Split size={17} />} {desmontado ? 'Montar o carro' : 'Desmontar o carro'}
          </button>
        </div>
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
          <strong className="estado" style={{ color: COR_HEX[estados[peca.id].cor] }}>
            <b className="dot" style={{ background: COR_HEX[estados[peca.id].cor] }} /> {estados[peca.id].motivo}
          </strong>
          <button className="link muted" onClick={() => setEditPrazo(true)}>
            {prazo!.fazer} a cada {[prazo!.km ? kmFmt(prazo!.km) : '', prazo!.meses ? `${prazo!.meses} meses` : ''].filter(Boolean).join(' ou ') || '…'} <Pencil size={13} />
          </button>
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
              <button key={rotulo} className="btn" onClick={() => setEdit({ peca: peca.id, tipo: verbo, titulo: `${verbo}: ${peca.nome}`, km: s.carro.km })}>
                {rotulo}
              </button>
            ))}
          </div>
          <div className="row acoes">
            {MARCAS.map(([cor, rotulo]) => {
              const on = s.marcas[peca.id] === cor;
              return (
                <button
                  key={cor}
                  className={`btn marca ${on ? cor : ''}`}
                  aria-pressed={on}
                  onClick={() => {
                    const { [peca.id]: _, ...resto } = s.marcas;
                    s.set({ marcas: on ? resto : { ...resto, [peca.id]: cor } });
                  }}
                >
                  <b className="dot" style={{ background: COR_HEX[cor] }} /> {rotulo}
                </button>
              );
            })}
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
          const { cor, motivo } = estados[p.id];
          return (
            <button key={p.id} className="card row peca" onClick={() => setId(p.id)}>
              <b className={`num ${cor}`}>{PECAS.indexOf(p) + 1}</b>
              <span className="item">
                <strong>{p.nome}</strong>
                <small style={{ color: COR_HEX[cor] }}>{motivo}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          );
        })
      )}

      {editPrazo && peca && (
        <Form<Prazo & { id: string }>
          title={`Prazo: ${peca.nome}`}
          campos={[
            { name: 'fazer', label: 'O que fazer', options: ['Trocar', 'Verificar'] },
            { name: 'km', label: 'A cada (km)', type: 'number' },
            { name: 'meses', label: 'ou a cada (meses)', type: 'number' },
          ]}
          item={prazo!}
          onSave={({ fazer, km, meses }) => s.set({ prazos: { ...s.prazos, [peca.id]: { fazer, km, meses } } })}
          onClose={() => setEditPrazo(false)}
        />
      )}
      {edit && (
        <Form<Manutencao>
          title={edit.id ? 'Editar serviço' : 'Registrar serviço'}
          campos={camposManutencao}
          item={edit}
          onSave={registrarServico}
          onDelete={(x) => s.remover('manutencoes', x)}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
