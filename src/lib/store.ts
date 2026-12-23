import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Avaliacao, Calibragem, Carro, Gasto, Lembrete, Manutencao, Oficina, Prazo, Relato, Revisao } from './types';

/** Tudo que pertence a um carro. */
export interface CarroDados {
  carro: Carro;
  manutencoes: Manutencao[];
  gastos: Gasto[];
  lembretes: Lembrete[];
  relatos: Relato[];
  calibragens: Calibragem[];
  avaliacao: Avaliacao | null;
  revisoes: Revisao[];
  marcados: string[];
  /** Peças que o dono marcou à mão; o próximo serviço na peça limpa a marca. */
  marcas: Record<string, 'amarelo' | 'vermelho'>;
  /** Prazos ajustados pelo dono, por peça. */
  prazos: Record<string, Prazo>;
}

/** Oficinas valem para todos os carros. */
export interface Dados {
  carros: CarroDados[];
  ativo: string;
  oficinas: Oficina[];
}

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const vazio = (carro: Carro): CarroDados => ({
  carro, manutencoes: [], gastos: [], lembretes: [], relatos: [], calibragens: [], avaliacao: null, revisoes: [], marcados: [], marcas: {}, prazos: {},
});

const PRIMEIRO: Carro = {
  id: 'primeiro', nome: 'Volkswagen up! take 1.0 MA', apelido: '', ano: 2015, km: 0, foto: '', modelo: 'VW up! 1.0',
  intervaloKm: 0, intervaloMeses: 0, substituir: '', inspecionar: '', specs: '', psiDiant: 0, psiTras: 0, airbagOk: false,
};

export const INICIAL: Dados = { carros: [vazio(PRIMEIRO)], ativo: PRIMEIRO.id, oficinas: [] };

type Listas = 'manutencoes' | 'gastos' | 'lembretes' | 'relatos' | 'calibragens' | 'oficinas';
type Item = { id: string };

interface Store extends Dados {
  /** Altera o carro selecionado. */
  set: (patch: Partial<CarroDados>) => void;
  restaurar: (dados: Dados) => void;
  ativar: (id: string) => void;
  salvarCarro: (carro: Carro) => void;
  removerCarro: (id: string) => void;
  salvar: <T extends Item>(lista: Listas, item: T) => void;
  remover: (lista: Listas, id: string) => void;
}

const selecionado = (s: Dados) => s.carros.find((c) => c.carro.id === s.ativo) ?? s.carros[0];
const noAtivo = (s: Dados, mudar: (c: CarroDados) => Partial<CarroDados>) => {
  const alvo = selecionado(s);
  return { carros: s.carros.map((c) => (c === alvo ? { ...c, ...mudar(c) } : c)) };
};
const upsert = (lista: Item[], item: Item) =>
  lista.some((x) => x.id === item.id) ? lista.map((x) => (x.id === item.id ? item : x)) : [item, ...lista];

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...INICIAL,
      set: (patch) => set((s) => noAtivo(s, () => patch)),
      restaurar: (dados) => set(dados),
      ativar: (ativo) => set({ ativo }),
      // Carro novo já fica selecionado; editar não muda a seleção.
      salvarCarro: (carro) =>
        set((s) =>
          s.carros.some((c) => c.carro.id === carro.id)
            ? { carros: s.carros.map((c) => (c.carro.id === carro.id ? { ...c, carro } : c)) }
            : { carros: [...s.carros, vazio(carro)], ativo: carro.id },
        ),
      removerCarro: (id) =>
        set((s) => {
          const carros = s.carros.filter((c) => c.carro.id !== id);
          if (!carros.length) return {};
          return { carros, ativo: s.ativo === id ? carros[0].carro.id : s.ativo };
        }),
      salvar: (lista, item) =>
        set((s) =>
          lista === 'oficinas'
            ? { oficinas: upsert(s.oficinas, item) as Oficina[] }
            : noAtivo(s, (c) => ({ [lista]: upsert(c[lista], item) })),
        ),
      remover: (lista, id) =>
        set((s) =>
          lista === 'oficinas'
            ? { oficinas: s.oficinas.filter((x) => x.id !== id) }
            : noAtivo(s, (c) => ({ [lista]: (c[lista] as Item[]).filter((x) => x.id !== id) })),
        ),
    }),
    { name: 'garagem-v1' },
  ),
);

/** Dados do carro selecionado, lidos fora do React. */
export const atual = () => selecionado(useStore.getState());

export function useGaragem() {
  const s = useStore();
  return { ...s, ...selecionado(s) };
}

export function exportar(): string {
  const { carros, ativo, oficinas } = useStore.getState();
  return JSON.stringify({ app: 'garagem', versao: 1, dados: { carros, ativo, oficinas } });
}

/** Valida o backup antes de substituir os dados; lança erro sem tocar em nada se não for um backup. */
export function lerBackup(texto: string): Dados {
  const json = JSON.parse(texto);
  const d = json?.dados;
  const listas = ['manutencoes', 'gastos', 'lembretes', 'relatos', 'calibragens', 'revisoes', 'marcados'];
  const carroOk = (c: any) => typeof c?.carro?.id === 'string' && typeof c.carro.km === 'number' && c.marcas && c.prazos && listas.every((k) => Array.isArray(c[k]));
  if (json?.app !== 'garagem' || !Array.isArray(d?.oficinas) || !d.carros?.length || !d.carros.every(carroOk)) {
    throw new Error('Arquivo não é um backup do Garagem.');
  }
  return d;
}

/** Salva o serviço, atualiza o km do carro e limpa a marca manual da peça. */
export function registrarServico(m: Manutencao) {
  const { salvar, set } = useStore.getState();
  const novo = !atual().manutencoes.some((x) => x.id === m.id);
  salvar('manutencoes', m);
  const { carro, marcas } = atual();
  if (m.km > carro.km) set({ carro: { ...carro, km: m.km } });
  if (novo && m.peca && marcas[m.peca]) {
    const { [m.peca]: _, ...resto } = marcas;
    set({ marcas: resto });
  }
}
