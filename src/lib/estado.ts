import type { Cor, Manutencao, Prazo } from './types';
import type { CarroDados } from './store';
import { modeloDe } from '../data/modelos';
import { dataFmt, isoDia, kmFmt, parseDia, situacaoPneu, todosLembretes, ultimaCalibragem } from './calc';

export const COR_HEX: Record<Cor, string> = { verde: '#2fd39a', amarelo: '#ffc93c', vermelho: '#ff4d5e', cinza: '#8b92a3' };

/** Itens com troca periódica; os demais são apenas verificados a cada revisão. */
const TROCAS: Record<string, Omit<Prazo, 'fazer'>> = {
  velas: { km: 40000, meses: 48 },
  correia: { km: 120000, meses: 54 },
  tensor: { km: 120000, meses: 54 },
  poly_v: { km: 120000, meses: 54 },
  fluido: { km: 0, meses: 24 },
};

export function prazoDe(d: CarroDados, id: string): Prazo {
  const revisao = modeloDe(d.carro).intervalo;
  return d.prazos[id] ?? (id === 'oleo' || id === 'filtro_oleo' ? { fazer: 'Trocar', ...revisao } : TROCAS[id] ? { fazer: 'Trocar', ...TROCAS[id] } : { fazer: 'Verificar', ...revisao });
}

export function estadoPeca(d: CarroDados, id: string, hoje = new Date()): { cor: Cor; motivo: string } {
  const alerta = modeloDe(d.carro).alerta;
  if (alerta?.peca === id && !d.carro.airbagOk) return { cor: 'vermelho', motivo: 'Recall pendente' };
  if (d.marcas[id]) return { cor: d.marcas[id], motivo: d.marcas[id] === 'vermelho' ? 'Você marcou: precisa de troca' : 'Você marcou: atenção' };

  const prazo = prazoDe(d, id);
  // Olhar a peça não renova um prazo de troca.
  const servicos: Pick<Manutencao, 'data' | 'km'>[] = d.manutencoes.filter((m) => m.peca === id && (prazo.fazer === 'Verificar' || (m.tipo ?? 'Troca') === 'Troca'));
  if (id === 'pneus') {
    const c = ultimaCalibragem(d.calibragens);
    if (c) {
      const fora = ([['de', d.carro.psiDiant], ['dd', d.carro.psiDiant], ['te', d.carro.psiTras], ['td', d.carro.psiTras]] as const).some(([r, ideal]) => ['baixo', 'alto'].includes(situacaoPneu(c[r], ideal)));
      if (fora) return { cor: 'amarelo', motivo: 'Pressão fora do recomendado' };
      if (parseDia(todosLembretes([], d.calibragens)[0].data) <= hoje) return { cor: 'amarelo', motivo: 'Hora de calibrar' };
      servicos.push(c);
    }
  }
  const ultimo = servicos.reduce<(typeof servicos)[0] | null>((a, m) => (!a || m.data > a.data ? m : a), null);
  if (!ultimo) return { cor: 'cinza', motivo: 'Sem registro' };

  const vence = parseDia(ultimo.data);
  vence.setMonth(vence.getMonth() + prazo.meses);
  const dias = prazo.meses ? Math.ceil((vence.getTime() - hoje.getTime()) / 864e5) : Infinity;
  const km = prazo.km && ultimo.km ? ultimo.km + prazo.km - d.carro.km : Infinity;
  const troca = prazo.fazer === 'Trocar';
  const vencido = [km <= 0 ? `passou ${kmFmt(-km)}` : '', dias <= 0 ? `venceu em ${dataFmt(isoDia(vence))}` : ''].filter(Boolean).join(', ');
  if (vencido) return { cor: troca ? 'vermelho' : 'amarelo', motivo: `${prazo.fazer}: ${vencido}` };
  const falta = [km < Infinity ? kmFmt(km) : '', dias < Infinity ? `até ${dataFmt(isoDia(vence))}` : ''].filter(Boolean).join(' ou ');
  if (troca && (km <= 1000 || dias <= 30)) return { cor: 'amarelo', motivo: `Trocar em breve: ${falta}` };
  return { cor: 'verde', motivo: falta ? `Em dia: ${falta}` : 'Em dia' };
}
