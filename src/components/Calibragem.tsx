import { useState } from 'react';
import { Gauge } from 'lucide-react';
import { Sheet } from './ui';
import { atual, novoId, useGaragem } from '../lib/store';
import { dataFmt, isoDia, kmFmt, situacaoPneu, ultimaCalibragem } from '../lib/calc';
import { RODAS, type Calibragem as TCalibragem } from '../lib/types';

const TEXTO = { '': '', ok: 'ok', baixo: 'baixo', alto: 'alto' } as const;

/** Painel de calibragem: última medição por roda, histórico e registro. */
export function Calibragem() {
  const s = useGaragem();
  const [edit, setEdit] = useState<Partial<TCalibragem> | null>(null);
  const ultima = ultimaCalibragem(s.calibragens);
  const ideal = (roda: string) => (roda[0] === 'd' ? s.carro.psiDiant : s.carro.psiTras);
  // Sugere o recomendado ou a última medição: na maioria das vezes basta salvar.
  const sugestao = (k: (typeof RODAS)[number][0] | 'estepe') => edit?.[k] || (k !== 'estepe' && ideal(k)) || ultima?.[k] || '';

  return (
    <>
      <div className="rodas">
        {RODAS.map(([k, nome]) => {
          const sit = situacaoPneu(ultima?.[k] ?? 0, ideal(k));
          return (
            <div key={k} className={`roda ${sit}`}>
              <small>{nome}</small>
              <strong>{ultima?.[k] || '–'}</strong>
              <small>psi {TEXTO[sit]}</small>
            </div>
          );
        })}
      </div>
      <small>
        {ultima ? `Última calibragem: ${dataFmt(ultima.data)}. O app avisa 30 dias depois.` : 'Nenhuma calibragem registrada.'}
        {!s.carro.psiDiant && ' Informe a pressão recomendada ao editar o carro para comparar.'}
      </small>
      <button className="btn btn-primary" onClick={() => setEdit({})}>
        <Gauge size={17} /> Registrar calibragem
      </button>
      {[...s.calibragens]
        .sort((a, b) => b.data.localeCompare(a.data))
        .slice(0, 6)
        .map((c) => (
          <button key={c.id} className="linha" onClick={() => setEdit(c)}>
            <span>{dataFmt(c.data)}</span>
            <small>
              {RODAS.map(([k]) => c[k] || '–').join(' / ')} psi{c.km ? ` · ${kmFmt(c.km)}` : ''}
            </small>
          </button>
        ))}

      {edit && (
        <Sheet title="Calibragem (psi)" onClose={() => setEdit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const n = (k: string) => Number(fd.get(k)) || 0;
              const km = n('km');
              s.salvar('calibragens', { id: edit.id ?? novoId(), data: String(fd.get('data')), km, de: n('de'), dd: n('dd'), te: n('te'), td: n('td'), estepe: n('estepe') });
              if (km > s.carro.km) s.set({ carro: { ...atual().carro, km } });
              setEdit(null);
            }}
          >
            <div className="rodas vista">
              {RODAS.map(([k, nome]) => (
                <label key={k}>
                  {nome}
                  <input name={k} type="number" inputMode="decimal" min={0} max={80} step="any" defaultValue={sugestao(k)} />
                </label>
              ))}
            </div>
            <label>
              Estepe
              <input name="estepe" type="number" inputMode="decimal" min={0} max={80} step="any" defaultValue={sugestao('estepe')} />
            </label>
            <label>
              Data
              <input name="data" type="date" required defaultValue={edit.data ?? isoDia(new Date())} />
            </label>
            <label>
              Km
              <input name="km" type="number" inputMode="decimal" min={0} defaultValue={edit.km || s.carro.km || ''} />
            </label>
            <button className="btn btn-primary">Salvar</button>
            {edit.id && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  if (!confirm('Excluir esta calibragem?')) return;
                  s.remover('calibragens', edit.id!);
                  setEdit(null);
                }}
              >
                Excluir
              </button>
            )}
          </form>
        </Sheet>
      )}
    </>
  );
}
