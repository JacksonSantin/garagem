import { describe, expect, it } from 'vitest';
import { lancamentos, notificacoes, proximaRevisao, resumoMes, vencendo } from '../lib/calc';
import { exportar, lerBackup, useStore } from '../lib/store';

describe('proximaRevisao', () => {
  const hoje = new Date(2026, 11, 23);
  it('usa o próximo marco de 10 mil km sem histórico', () => {
    expect(proximaRevisao(34732, [], hoje)).toMatchObject({ alvo: 40000, faltam: 5268, status: 'em dia' });
  });
  it('atrasa por km ou por 6 meses', () => {
    expect(proximaRevisao(51000, [{ km: 40000, data: '2026-10-01' }], hoje).status).toBe('atrasada');
    expect(proximaRevisao(41000, [{ km: 40000, data: '2026-06-01' }], hoje).status).toBe('atrasada');
    expect(proximaRevisao(49500, [{ km: 40000, data: '2026-10-01' }], hoje).status).toBe('perto');
  });
});

describe('gastos', () => {
  it('soma manutenções junto e compara com o mês anterior', () => {
    const todos = lancamentos(
      [
        { id: '1', categoria: 'Seguro', data: '2026-01-10', valor: 100, obs: '' },
        { id: '2', categoria: 'Lavagem', data: '2025-12-05', valor: 40, obs: '' },
      ],
      [{ id: '3', titulo: 'Óleo', data: '2026-01-15', km: 1, valor: 200, obs: '' }],
    );
    const r = resumoMes(todos, '2026-01');
    expect(r).toMatchObject({ total: 300, quantidade: 2, ticket: 150, diferenca: 260 });
    expect(r.porCategoria[0]).toEqual(['Manutenção', 200]);
  });
});

describe('alertas', () => {
  const l = [{ id: '1', titulo: 'IPVA', data: '2027-01-31', km: 0 }, { id: '2', titulo: 'Óleo', data: '', km: 50000 }];
  it('agenda só datas futuras', () => {
    expect(notificacoes(l, new Date(2027, 0, 25)).map((n) => n.at.getDate())).toEqual([31]);
  });
  it('avisa por km a 1.000 km', () => {
    expect(vencendo(l, 49100, new Date(2026, 11, 23)).map((x) => x.id)).toEqual(['2']);
  });
});

describe('backup', () => {
  it('ida e volta, e recusa arquivo estranho', () => {
    useStore.getState().set({ marcados: ['a'] });
    expect(lerBackup(exportar()).marcados).toEqual(['a']);
    expect(() => lerBackup('{"app":"outro"}')).toThrow();
  });
});
