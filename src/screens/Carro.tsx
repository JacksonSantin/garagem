import { useState } from 'react';
import { AlertTriangle, Camera, ChevronRight, Pencil, Plus, Share2, Wrench } from 'lucide-react';
import { Form, Tabs, type Campo } from '../components/ui';
import { CarArt } from '../components/CarArt';
import { atual, useGaragem } from '../lib/store';
import { CarroForm } from '../components/CarroForm';
import { PECAS } from '../data/pecas';
import { modeloDe } from '../data/modelos';
import { dataFmt, kmFmt, lancamentos, ID_CALIBRAR, money, proximaRevisao, todosLembretes, vencendo } from '../lib/calc';
import { CATEGORIAS, type Gasto, type Lembrete, type Manutencao } from '../lib/types';
import type { Tela } from '../App';

export const camposManutencao = [
    { name: 'titulo', label: 'O que foi feito', required: true },
    { name: 'data', label: 'Data', type: 'date', required: true },
    { name: 'km', label: 'Km', type: 'number', required: true },
    { name: 'valor', label: 'Valor (R$)', type: 'number' },
    { name: 'peca', label: 'Peça', options: [['', 'Outra'], ...PECAS.map((p) => [p.id, p.nome] as const)] },
    { name: 'obs', label: 'Observação', type: 'textarea' },
  ] satisfies Campo[];
const campos = {
  Manutenções: camposManutencao,
  Despesas: [
    { name: 'categoria', label: 'Categoria', options: CATEGORIAS },
    { name: 'valor', label: 'Valor (R$)', type: 'number', required: true },
    { name: 'data', label: 'Data', type: 'date', required: true },
    { name: 'obs', label: 'Observação' },
  ],
  Alertas: [
    { name: 'titulo', label: 'Aviso (ex.: IPVA, troca de óleo)', required: true },
    { name: 'data', label: 'Vence em (data)', type: 'date' },
    { name: 'km', label: 'ou ao chegar em (km)', type: 'number' },
  ],
} satisfies Record<string, Campo[]>;
const LISTA = { Manutenções: 'manutencoes', Despesas: 'gastos', Alertas: 'lembretes' } as const;
type Aba = keyof typeof LISTA;

/** Reduz a foto antes de guardar: o localStorage tem poucos MB. */
async function reduzirFoto(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k;
  c.height = img.height * k;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

export function CarroScreen({ ir }: { ir: (t: Tela) => void }) {
  const s = useGaragem();
  const [aba, setAba] = useState<Aba>('Manutenções');
  const [edit, setEdit] = useState<Partial<Manutencao & Gasto & Lembrete> | null>(null);
  const [editCarro, setEditCarro] = useState(false);
  const modelo = modeloDe(s.carro);
  const rev = proximaRevisao(s.carro.km, s.revisoes, modelo.intervalo);
  const alertas = vencendo(todosLembretes(s.lembretes, s.calibragens), s.carro.km);
  const total = lancamentos(s.gastos, s.manutencoes).reduce((a, x) => a + x.valor, 0);
  const lista = [...s[LISTA[aba]]].sort((a, b) => b.data.localeCompare(a.data));

  return (
    <>
      <header className="hero">
        {s.carro.foto ? <img src={s.carro.foto} alt="Foto do seu carro" /> : <CarArt />}
        <label className="icon hero-l" aria-label="Trocar foto">
          <Camera size={18} />
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                s.set({ carro: { ...s.carro, foto: await reduzirFoto(f) } });
              } catch {
                alert('Não foi possível usar essa imagem.');
              }
            }}
          />
        </label>
        <button className="icon hero-r" aria-label="Compartilhar histórico" onClick={() => ir('compartilhar')}>
          <Share2 size={18} />
        </button>
      </header>

      {s.carros.length > 1 && (
        <div className="row wrap" role="group" aria-label="Escolher carro">
          {s.carros.map((c) => (
            <button key={c.carro.id} className={`pill ${c.carro.id === s.carro.id ? '' : 'pill-off'}`} aria-pressed={c.carro.id === s.carro.id} onClick={() => s.ativar(c.carro.id)}>
              {c.carro.nome}
            </button>
          ))}
        </div>
      )}
      <div className="eyebrow">{s.carro.apelido ? `A garagem de ${s.carro.apelido}` : 'Minha garagem'}</div>
      <h1>{s.carro.nome}</h1>
      <button className="link muted" onClick={() => setEditCarro(true)}>
        Ano {s.carro.ano} · {s.carro.km ? kmFmt(s.carro.km) : 'informe o km'} <Pencil size={13} />
      </button>

      <button className={`banner ${rev.status === 'em dia' ? 'ok' : 'warn'}`} onClick={() => ir('revisao')}>
        <Wrench size={20} />
        <span>
          <strong>Revisão de {kmFmt(rev.alvo)}</strong>
          <small>
            {!s.carro.km ? 'Informe o km atual' : `Revisão ${rev.status}${rev.prazo ? ` · até ${dataFmt(rev.prazo)}` : ''}`}
          </small>
        </span>
        <ChevronRight size={18} />
      </button>
      {modelo.alerta && !s.carro.airbagOk && (
        <div className="banner warn">
          <AlertTriangle size={20} />
          <span>
            <strong>{modelo.alerta.titulo}</strong>
            <small>{modelo.alerta.texto}</small>
            <button className="link" onClick={() => confirm('Confirmou na Volkswagen que o airbag está resolvido?') && s.set({ carro: { ...s.carro, airbagOk: true } })}>
              Já resolvi
            </button>
          </span>
        </div>
      )}
      {alertas.map((a) => (
        <button key={a.id} className="banner warn" onClick={() => (a.id === ID_CALIBRAR ? ir('pecas') : setAba('Alertas'))}>
          <AlertTriangle size={20} />
          <span>
            <strong>{a.titulo}</strong>
            <small>{[dataFmt(a.data), a.km ? kmFmt(a.km) : ''].filter(Boolean).join(' · ')}</small>
          </span>
        </button>
      ))}

      <Tabs items={['Manutenções', 'Despesas', 'Alertas']} value={aba} onChange={setAba} />
      <div className="row between">
        <span className="muted">{aba === 'Despesas' ? `Total geral ${money(total)}` : `${lista.length} registro(s)`}</span>
        <button className="chip" onClick={() => setEdit({})}>
          <Plus size={15} /> Novo
        </button>
      </div>
      {lista.map((i) => {
        const x = i as Partial<Manutencao & Gasto & Lembrete>;
        return (
          <button key={i.id} className="card item" onClick={() => setEdit(x)}>
            <strong>{x.titulo ?? x.categoria}</strong>
            <small>
              {[x.km ? kmFmt(x.km) : '', dataFmt(x.data ?? ''), x.valor ? money(x.valor) : '', x.categoria ? x.obs : ''].filter(Boolean).join(' · ')}
            </small>
          </button>
        );
      })}
      {!lista.length && <p className="empty">Nada registrado ainda.</p>}

      {edit && (
        <Form
          title={aba === 'Manutenções' ? 'Manutenção' : aba === 'Despesas' ? 'Despesa' : 'Alerta'}
          campos={campos[aba]}
          item={edit}
          onSave={(item) => {
            s.salvar(LISTA[aba], item as { id: string });
            const km = (item as Partial<Manutencao>).km ?? 0;
            if (aba === 'Manutenções' && km > s.carro.km) s.set({ carro: { ...atual().carro, km } });
          }}
          onDelete={(id) => s.remover(LISTA[aba], id)}
          onClose={() => setEdit(null)}
        />
      )}
      {editCarro && <CarroForm carro={s.carro} onClose={() => setEditCarro(false)} />}
    </>
  );
}
