export const CATEGORIAS = ['Combustível', 'Manutenção', 'Seguro', 'IPVA', 'Financiamento', 'Lavagem', 'Outros'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const MODELOS_NOMES = ['Genérico', 'VW up! 1.0'] as const;
export interface Carro {
  id: string; nome: string; apelido: string; ano: number; km: number; foto: string;
  modelo: (typeof MODELOS_NOMES)[number];
  /** 0 ou vazio = usa o padrão do modelo. */
  intervaloKm: number; intervaloMeses: number; substituir: string; inspecionar: string; specs: string;
  airbagOk: boolean;
}
export interface Manutencao { id: string; titulo: string; data: string; km: number; valor: number; obs: string }
export interface Gasto { id: string; categoria: Categoria; data: string; valor: number; obs: string }
export interface Lembrete { id: string; titulo: string; data: string; km: number }
export interface Relato { id: string; titulo: string; detalhe: string; data: string; km: number }
export interface Oficina { id: string; nome: string; telefone: string; nota: number; obs: string }
export interface Avaliacao { conforto: number; consumo: number; desempenho: number; manutencao: number; compraria: boolean }
export interface Revisao { km: number; data: string }
