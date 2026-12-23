export const CATEGORIAS = ['Combustível', 'Manutenção', 'Seguro', 'IPVA', 'Financiamento', 'Lavagem', 'Outros'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const MODELOS_NOMES = ['Genérico', 'VW up! 1.0'] as const;
export type TipoServico = 'Troca' | 'Conserto' | 'Verificação';
/** Prazo de uma peça. "Trocar" vencido fica vermelho; "Verificar" vencido fica amarelo. */
export interface Prazo { fazer: 'Trocar' | 'Verificar'; km: number; meses: number }
export type Cor = 'verde' | 'amarelo' | 'vermelho' | 'cinza';
export interface Carro {
  id: string; nome: string; apelido: string; ano: number; km: number; foto: string;
  modelo: (typeof MODELOS_NOMES)[number];
  /** 0 ou vazio = usa o padrão do modelo. */
  intervaloKm: number; intervaloMeses: number; substituir: string; inspecionar: string; specs: string;
  /** Pressão recomendada em psi (etiqueta do carro); 0 = não informada. */
  psiDiant: number; psiTras: number;
  airbagOk: boolean;
}
export const RODAS = [['de', 'Diant. esquerda'], ['dd', 'Diant. direita'], ['te', 'Tras. esquerda'], ['td', 'Tras. direita']] as const;
/** Pressões em psi; 0 = não medido. */
export interface Calibragem { id: string; data: string; km: number; de: number; dd: number; te: number; td: number; estepe: number }
export interface Manutencao { id: string; titulo: string; data: string; km: number; valor: number; obs: string; /** id em data/pecas.ts */ peca?: string; tipo?: TipoServico }
export interface Gasto { id: string; categoria: Categoria; data: string; valor: number; obs: string }
export interface Lembrete { id: string; titulo: string; data: string; km: number }
export interface Relato { id: string; titulo: string; detalhe: string; data: string; km: number }
export interface Oficina { id: string; nome: string; telefone: string; nota: number; obs: string }
export interface Avaliacao { conforto: number; consumo: number; desempenho: number; manutencao: number; compraria: boolean }
export interface Revisao { km: number; data: string }
