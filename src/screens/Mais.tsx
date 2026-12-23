import { useState } from 'react';
import { BookOpen, Download, Phone, Plus, Share2, Star, Upload } from 'lucide-react';
import { Form } from '../components/ui';
import { UpdatePanel } from '../components/UpdatePanel';
import { exportar, lerBackup, useGaragem } from '../lib/store';
import { Manual } from '../components/Manual';
import { modeloDe } from '../data/modelos';
import { CarroForm } from '../components/CarroForm';
import { isoDia } from '../lib/calc';
import { shareFile } from '../lib/native';
import type { Carro, Oficina } from '../lib/types';
import type { Tela } from '../App';

export function MaisScreen({ ir }: { ir: (t: Tela) => void }) {
  const s = useGaragem();
  const [edit, setEdit] = useState<Partial<Oficina> | null>(null);
  const { manual } = modeloDe(s.carro);
  const [lendo, setLendo] = useState(false);
  const [carro, setCarro] = useState<Partial<Carro> | null>(null);

  return (
    <>
      <h1>Mais</h1>
      <button className="btn btn-primary" onClick={() => ir('compartilhar')}>
        <Share2 size={17} /> Histórico para venda
      </button>
      {manual && (
        <button className="btn" onClick={() => setLendo(true)}>
          <BookOpen size={17} /> {manual.titulo}
        </button>
      )}

      <div className="row between">
        <h3>Meus carros</h3>
        <button className="chip" onClick={() => setCarro({})}>
          <Plus size={15} /> Novo
        </button>
      </div>
      {s.carros.map(({ carro: c }) => (
        <button key={c.id} className="card item" onClick={() => setCarro(c)}>
          <strong>{c.nome}</strong>
          <small>{[c.ano || '', c.id === s.carro.id ? 'selecionado' : ''].filter(Boolean).join(' · ')}</small>
        </button>
      ))}

      <div className="row between">
        <h3>Minhas oficinas</h3>
        <button className="chip" onClick={() => setEdit({})}>
          <Plus size={15} /> Nova
        </button>
      </div>
      {s.oficinas.map((o) => (
        <div key={o.id} className="card row between">
          <button className="link item" onClick={() => setEdit(o)}>
            <strong>{o.nome}</strong>
            <small>
              <Star size={12} /> {o.nota || '–'} · {o.obs}
            </small>
          </button>
          {o.telefone && (
            <a className="icon" href={`tel:${o.telefone}`} aria-label={`Ligar para ${o.nome}`}>
              <Phone size={17} />
            </a>
          )}
        </div>
      ))}
      {!s.oficinas.length && <p className="empty">Guarde as oficinas em que você confia.</p>}

      <h3>Backup</h3>
      <p className="muted">Os dados ficam só neste aparelho. Exporte de vez em quando para não perder o histórico.</p>
      <button
        className="btn"
        onClick={() => void shareFile(`garagem-${isoDia(new Date())}.json`, exportar()).catch(() => undefined)}
      >
        <Download size={17} /> Exportar dados
      </button>
      <label className="btn">
        <Upload size={17} /> Importar backup
        <input
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const input = e.target;
            const f = input.files?.[0];
            if (!f) return;
            try {
              const dados = lerBackup(await f.text());
              if (confirm('Substituir todos os dados atuais pelos do backup?')) s.restaurar(dados);
            } catch {
              alert('Arquivo não é um backup válido do Garagem.');
            }
            input.value = '';
          }}
        />
      </label>

      <UpdatePanel />

      {lendo && manual && <Manual manual={manual} onClose={() => setLendo(false)} />}
      {carro && <CarroForm carro={carro} onClose={() => setCarro(null)} />}

      {edit && (
        <Form<Oficina>
          title="Oficina"
          campos={[
            { name: 'nome', label: 'Nome', required: true },
            { name: 'telefone', label: 'Telefone', type: 'tel' },
            { name: 'nota', label: 'Sua nota (0 a 10)', type: 'number' },
            { name: 'obs', label: 'Observação', type: 'textarea' },
          ]}
          item={edit}
          onSave={(o) => s.salvar('oficinas', o)}
          onDelete={(id) => s.remover('oficinas', id)}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
