import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Avaliacao, Carro, Gasto, Lembrete, Manutencao, Oficina, Relato, Revisao } from './types';

export interface Dados {
  carro: Carro;
  manutencoes: Manutencao[];
  gastos: Gasto[];
  lembretes: Lembrete[];
  relatos: Relato[];
  oficinas: Oficina[];
  avaliacao: Avaliacao | null;
  revisoes: Revisao[];
  marcados: string[];
  airbagOk: boolean;
}

export const INICIAL: Dados = {
  carro: { nome: 'Volkswagen up! take 1.0 MA', apelido: '', ano: 2015, km: 0, foto: '' },
  manutencoes: [], gastos: [], lembretes: [], relatos: [], oficinas: [], avaliacao: null, revisoes: [], marcados: [], airbagOk: false,
};

type Listas = 'manutencoes' | 'gastos' | 'lembretes' | 'relatos' | 'oficinas';

interface Store extends Dados {
  set: (patch: Partial<Dados>) => void;
  salvar: <K extends Listas>(lista: K, item: Dados[K][number]) => void;
  remover: (lista: Listas, id: string) => void;
}

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...INICIAL,
      set: (patch) => set(patch),
      salvar: (lista, item) =>
        set((s) => {
          const atual = s[lista] as { id: string }[];
          const existe = atual.some((x) => x.id === item.id);
          return { [lista]: existe ? atual.map((x) => (x.id === item.id ? item : x)) : [item, ...atual] };
        }),
      remover: (lista, id) => set((s) => ({ [lista]: (s[lista] as { id: string }[]).filter((x) => x.id !== id) })),
    }),
    { name: 'garagem-up-v1' },
  ),
);

export function exportar(): string {
  const s = useStore.getState();
  const dados = Object.fromEntries(Object.keys(INICIAL).map((k) => [k, s[k as keyof Dados]]));
  return JSON.stringify({ app: 'garagem-up', versao: 1, dados });
}

/** Valida o backup antes de substituir os dados; lança erro sem tocar em nada se não for um backup. */
export function lerBackup(texto: string): Dados {
  const json = JSON.parse(texto);
  const d = json?.dados;
  const listas = Object.entries(INICIAL).filter(([, v]) => Array.isArray(v)).map(([k]) => k);
  if (json?.app !== 'garagem-up' || typeof d?.carro?.km !== 'number' || !listas.every((k) => Array.isArray(d[k]))) {
    throw new Error('Arquivo não é um backup do Garagem Up.');
  }
  return { ...INICIAL, ...d };
}
