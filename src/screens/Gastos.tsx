import { useState } from 'react';
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { useGaragem } from '../lib/store';
import { isoDia, lancamentos, money, parseDia, resumoMes } from '../lib/calc';
import type { Categoria } from '../lib/types';

export const CORES: Record<Categoria, string> = {
  Combustível: '#4cc3ff', Manutenção: '#fa7d1e', Seguro: '#2fd39a', IPVA: '#ffc44d',
  Financiamento: '#ff5f8f', Lavagem: '#9b6dff', Outros: '#8b92a3',
};

export function GastosScreen() {
  const s = useGaragem();
  const [mes, setMes] = useState(isoDia(new Date()).slice(0, 7));
  const r = resumoMes(lancamentos(s.gastos, s.manutencoes), mes);
  const max = Math.max(1, ...r.porDia.map(([, v]) => v));
  const mover = (n: number) => {
    const d = parseDia(`${mes}-01`);
    d.setMonth(d.getMonth() + n);
    setMes(isoDia(d).slice(0, 7));
  };
  let acc = 0;
  const fatias = r.porCategoria.map(([c, v]) => `${CORES[c]} ${acc}% ${(acc += (v / r.total) * 100)}%`).join(', ');

  return (
    <>
      <h1>Gastos</h1>
      <div className="card row between">
        <button className="icon" onClick={() => mover(-1)} aria-label="Mês anterior">
          <ChevronLeft size={18} />
        </button>
        <strong>{parseDia(`${mes}-01`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
        <button className="icon" onClick={() => mover(1)} aria-label="Próximo mês">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="card row between">
        <div>
          <small>Gasto no período</small>
          <div className="big">{money(r.total)}</div>
          <small className={r.diferenca > 0 ? 'orange' : 'green'}>
            {r.diferenca > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />} {money(Math.abs(r.diferenca))}{' '}
            {r.diferenca > 0 ? 'a mais' : 'a menos'} que o mês anterior
          </small>
        </div>
        <div className="right">
          <small>Ticket médio</small>
          <div>{money(r.ticket)}</div>
          <small>{r.quantidade} gasto(s)</small>
        </div>
      </div>
      {!r.total ? (
        <p className="empty">Nenhum gasto neste mês.</p>
      ) : (
        <>
          <div className="card">
            <strong>Evolução diária</strong>
            <div className="bars">
              {r.porDia.map(([d, v]) => (
                <div key={d} title={money(v)}>
                  <i style={{ height: `${(v / max) * 100}%` }} />
                  <small>{d.slice(8)}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <strong>Por categoria</strong>
            <div className="donut" style={{ background: `conic-gradient(${fatias})` }} aria-hidden />
            {r.porCategoria.map(([c, v]) => (
              <div key={c} className="row between">
                <span>
                  <b className="dot" style={{ background: CORES[c] }} /> {c} ({((v / r.total) * 100).toFixed(1)}%)
                </span>
                <span>{money(v)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
