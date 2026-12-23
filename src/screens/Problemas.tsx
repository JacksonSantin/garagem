import { useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { Form, Tabs } from '../components/ui';
import { useGaragem } from '../lib/store';
import { dataFmt, kmFmt } from '../lib/calc';
import { modeloDe } from '../data/modelos';
import type { Avaliacao, Relato } from '../lib/types';

const NOTAS = [
  ['conforto', 'Conforto'],
  ['consumo', 'Consumo'],
  ['desempenho', 'Desempenho'],
  ['manutencao', 'Manutenção'],
] as const;

const Fonte = ({ url }: { url: string }) => (
  <a href={url} target="_blank" rel="noreferrer" className="link">
    Fonte <ExternalLink size={12} />
  </a>
);

export function ProblemasScreen() {
  const s = useGaragem();
  const { problemas, recalls } = modeloDe(s.carro);
  const [aba, setAba] = useState<'Problemas' | 'Recalls' | 'Meus relatos' | 'Avaliação'>('Problemas');
  const [edit, setEdit] = useState<Partial<Relato> | null>(null);
  const av: Avaliacao = s.avaliacao ?? { conforto: 5, consumo: 5, desempenho: 5, manutencao: 5, compraria: true };
  const media = NOTAS.reduce((a, [k]) => a + av[k], 0) / NOTAS.length;

  return (
    <>
      <h1>Problemas do modelo</h1>
      <Tabs items={['Problemas', 'Recalls', 'Meus relatos', 'Avaliação']} value={aba} onChange={setAba} />

      {aba === 'Problemas' && !problemas.length && <p className="empty">Sem pesquisa para este modelo. Use “Meus relatos”.</p>}
      {aba === 'Problemas' &&
        problemas.map((p) => (
          <details key={p.titulo} className="card">
            <summary>
              <strong>{p.titulo}</strong>
              <small className="purple">{p.km}</small>
            </summary>
            <p>
              <b>Sintomas:</b> {p.sintoma}
            </p>
            <p>
              <b>Solução:</b> {p.solucao}
            </p>
            <Fonte url={p.fonte} />
          </details>
        ))}

      {aba === 'Recalls' && (
        <>
          <p className="muted">Confira pelo chassi em uma concessionária se o seu carro está incluído e se o reparo já foi feito.</p>
          {!recalls.length && <p className="empty">Nenhum recall cadastrado para este modelo.</p>}
          {recalls.map((r) => (
            <div key={r.titulo} className="card">
              <strong>{r.titulo}</strong>
              <p>{r.detalhe}</p>
              <Fonte url={r.fonte} />
            </div>
          ))}
        </>
      )}

      {aba === 'Meus relatos' && (
        <>
          <div className="row between">
            <span className="muted">{s.relatos.length} relato(s)</span>
            <button className="chip" onClick={() => setEdit({ km: s.carro.km })}>
              <Plus size={15} /> Novo
            </button>
          </div>
          {s.relatos.map((r) => (
            <button key={r.id} className="card item" onClick={() => setEdit(r)}>
              <strong>{r.titulo}</strong>
              <small>{[r.km ? kmFmt(r.km) : '', dataFmt(r.data), r.detalhe].filter(Boolean).join(' · ')}</small>
            </button>
          ))}
          {!s.relatos.length && <p className="empty">Anote aqui barulhos, falhas e consertos.</p>}
        </>
      )}

      {aba === 'Avaliação' && (
        <div className="card">
          <div className="score">
            {s.avaliacao ? media.toFixed(1) : '–'}
            <small>/10</small>
          </div>
          {NOTAS.map(([k, label]) => (
            <label key={k} className="slider">
              <span>{label}</span>
              <input type="range" min="0" max="10" value={av[k]} onChange={(e) => s.set({ avaliacao: { ...av, [k]: Number(e.target.value) } })} />
              <output>{av[k]}</output>
            </label>
          ))}
          <label className="row">
            <input type="checkbox" checked={av.compraria} onChange={(e) => s.set({ avaliacao: { ...av, compraria: e.target.checked } })} />
            Compraria novamente
          </label>
        </div>
      )}

      {edit && (
        <Form<Relato>
          title="Relato"
          campos={[
            { name: 'titulo', label: 'O que aconteceu', required: true },
            { name: 'data', label: 'Data', type: 'date', required: true },
            { name: 'km', label: 'Km', type: 'number' },
            { name: 'detalhe', label: 'Detalhes', type: 'textarea' },
          ]}
          item={edit}
          onSave={(r) => s.salvar('relatos', r)}
          onDelete={(id) => s.remover('relatos', id)}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
