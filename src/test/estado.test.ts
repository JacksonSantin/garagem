import { beforeEach, describe, expect, it } from 'vitest';
import { atual, INICIAL, registrarServico, useStore } from '../lib/store';
import { estadoPeca } from '../lib/estado';
import type { TipoServico } from '../lib/types';

const hoje = new Date(2026, 11, 23);
const cor = (id: string) => estadoPeca(atual(), id, hoje).cor;
const servico = (peca: string, data: string, km: number, tipo: TipoServico = 'Troca') =>
  registrarServico({ id: `${peca}${data}${tipo}`, titulo: 'x', data, km, valor: 0, obs: '', peca, tipo });

beforeEach(() => {
  useStore.getState().restaurar(INICIAL);
  useStore.getState().set({ carro: { ...atual().carro, km: 50000 } });
});

describe('estadoPeca', () => {
  it('sem registro é cinza, nunca verde; recall pendente é vermelho', () => {
    expect(cor('oleo')).toBe('cinza');
    expect(cor('airbag')).toBe('vermelho');
  });
  it('troca: verde, amarelo perto do prazo e vermelho vencida, por km ou por tempo', () => {
    servico('oleo', '2026-12-01', 49000);
    expect(cor('filtro_oleo')).toBe('cinza');
    servico('filtro_oleo', '2025-01-01', 30000);
    expect([cor('oleo'), cor('filtro_oleo')]).toEqual(['verde', 'vermelho']);
    servico('velas', '2026-12-01', 10500);
    servico('correia', '2020-01-01', 49000);
    expect([cor('oleo'), cor('velas'), cor('correia')]).toEqual(['verde', 'amarelo', 'vermelho']);
  });
  it('verificar não renova prazo de troca, e verificação vencida é só atenção', () => {
    servico('oleo', '2025-01-01', 30000);
    servico('oleo', '2026-12-20', 50000, 'Verificação');
    servico('bateria', '2025-01-01', 30000, 'Verificação');
    expect([cor('oleo'), cor('bateria')]).toEqual(['vermelho', 'amarelo']);
  });
  it('marca manual vale até o próximo serviço', () => {
    useStore.getState().set({ marcas: { bateria: 'vermelho' } });
    expect(cor('bateria')).toBe('vermelho');
    servico('bateria', '2026-12-20', 50000);
    expect(cor('bateria')).toBe('verde');
  });
  it('pneu fora da pressão recomendada é atenção', () => {
    useStore.getState().set({ carro: { ...atual().carro, psiDiant: 30, psiTras: 30 } });
    const c = { id: 'c', data: '2026-12-20', km: 50000, de: 30, dd: 30, te: 30, td: 30, estepe: 0 };
    useStore.getState().salvar('calibragens', c);
    expect(cor('pneus')).toBe('verde');
    useStore.getState().salvar('calibragens', { ...c, td: 24 });
    expect(cor('pneus')).toBe('amarelo');
  });
});
