import { CircleCheck, Circle } from 'lucide-react';
import { useStore } from '../lib/store';
import { dataFmt, isoDia, kmFmt, proximaRevisao } from '../lib/calc';
import { ESPECIFICACOES, NOTA_PLANO, itensRevisao } from '../data/up';

export function RevisaoScreen() {
  const s = useStore();
  const rev = proximaRevisao(s.carro.km, s.revisoes);
  const { substituir, inspecionar } = itensRevisao(rev.alvo);
  const chave = (item: string) => `${rev.alvo}:${item}`;
  const total = substituir.length + inspecionar.length;
  const feitos = [...substituir, ...inspecionar].filter((i) => s.marcados.includes(chave(i))).length;

  const grupo = (titulo: string, itens: string[]) => (
    <>
      <h3>{titulo}</h3>
      {itens.map((i) => {
        const k = chave(i);
        const on = s.marcados.includes(k);
        return (
          <button
            key={i}
            className="card check"
            aria-pressed={on}
            onClick={() => s.set({ marcados: on ? s.marcados.filter((m) => m !== k) : [...s.marcados, k] })}
          >
            {on ? <CircleCheck size={20} className="green" /> : <Circle size={20} />}
            {i}
          </button>
        );
      })}
    </>
  );

  return (
    <>
      <h1>Revisão de {kmFmt(rev.alvo)}</h1>
      <p className="banner ok">
        <span>{NOTA_PLANO}</span>
      </p>
      <div className="card">
        <div className="row between muted">
          <span>Km atual: {s.carro.km.toLocaleString('pt-BR')}</span>
          <span>{rev.faltam >= 0 ? `Faltam ${kmFmt(rev.faltam)}` : `Passou ${kmFmt(-rev.faltam)}`}</span>
        </div>
        <progress max={total} value={feitos} aria-label="Itens verificados" />
        <small>
          {feitos}/{total} verificados
        </small>
      </div>
      <details className="card">
        <summary>
          <strong>Especificações do carro</strong>
        </summary>
        {ESPECIFICACOES.map(([nome, valor]) => (
          <p key={nome}>
            <b>{nome}:</b> {valor}
          </p>
        ))}
      </details>
      {grupo('Substituir', substituir)}
      {grupo('Inspecionar', inspecionar)}
      <button
        className="btn btn-primary"
        onClick={() => {
          if (!confirm(`Concluir a revisão de ${kmFmt(rev.alvo)}? (${feitos}/${total} itens marcados)`)) return;
          s.set({ revisoes: [...s.revisoes, { km: rev.alvo, data: isoDia(new Date()) }] });
        }}
      >
        Concluir revisão
      </button>
      <button className="btn btn-danger" onClick={() => s.set({ marcados: s.marcados.filter((m) => !m.startsWith(`${rev.alvo}:`)) })}>
        Desmarcar itens
      </button>
      {s.revisoes.length > 0 && <h3>Concluídas</h3>}
      {s.revisoes.map((r) => (
        <div key={r.km} className="card row between">
          <span>
            {kmFmt(r.km)} · {dataFmt(r.data)}
          </span>
          <button className="link muted" onClick={() => confirm('Desfazer esta revisão?') && s.set({ revisoes: s.revisoes.filter((x) => x.km !== r.km) })}>
            Desfazer
          </button>
        </div>
      ))}
    </>
  );
}
