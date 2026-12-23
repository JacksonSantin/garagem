import { describe, expect, it } from 'vitest';
import { situacaoPneu, todosLembretes, lancamentos, notificacoes, proximaRevisao, resumoMes, vencendo } from '../lib/calc';
import { atual, exportar, lerBackup, useStore } from '../lib/store';
import { modeloDe } from '../data/modelos';

describe('proximaRevisao', () => {
  const hoje = new Date(2026, 11, 23);
  const semestral = { km: 10000, meses: 6 };
  it('usa o próximo marco de 10 mil km sem histórico', () => {
    expect(proximaRevisao(34732, [], semestral, hoje)).toMatchObject({ alvo: 40000, faltam: 5268, status: 'em dia' });
  });
  it('atrasa por km ou por 6 meses', () => {
    expect(proximaRevisao(51000, [{ km: 40000, data: '2026-10-01' }], semestral, hoje).status).toBe('atrasada');
    expect(proximaRevisao(41000, [{ km: 40000, data: '2026-06-01' }], semestral, hoje).status).toBe('atrasada');
    expect(proximaRevisao(49500, [{ km: 40000, data: '2026-10-01' }], semestral, hoje).status).toBe('perto');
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

describe('vários carros', () => {
  it('não mistura registros e nunca fica sem carro', () => {
    const { salvarCarro, salvar, removerCarro, ativar } = useStore.getState();
    const primeiro = atual().carro.id;
    salvar('relatos', { id: 'r1', titulo: 'ruído', detalhe: '', data: '2026-01-01', km: 1 });
    salvarCarro({ ...atual().carro, id: 'b', nome: 'Outro', modelo: 'Genérico' });
    expect(atual().carro.id).toBe('b');
    expect(atual().relatos).toEqual([]);
    ativar(primeiro);
    expect(atual().relatos).toHaveLength(1);
    removerCarro(primeiro);
    expect(atual().carro.id).toBe('b');
    removerCarro('b');
    expect(useStore.getState().carros).toHaveLength(1);
  });
  it('o que o usuário preenche vale mais que o padrão do modelo', () => {
    const base = atual().carro;
    const m = modeloDe({ ...base, modelo: 'Genérico', intervaloKm: 5000, substituir: 'Óleo\n\n Filtro ' });
    expect(m.intervalo).toEqual({ km: 5000, meses: 12 });
    expect(m.itens(5000).substituir).toEqual(['Óleo', 'Filtro']);
    expect(m.problemas).toEqual([]);
    expect(modeloDe({ ...base, modelo: 'VW up! 1.0', ano: 2020 }).alerta).toBeUndefined();
  });
});

describe('backup', () => {
  it('ida e volta, e recusa arquivo estranho', () => {
    useStore.getState().set({ marcados: ['a'] });
    expect(lerBackup(exportar()).carros[0].marcados).toEqual(['a']);
    expect(() => lerBackup('{"app":"outro"}')).toThrow();
  });
});

describe('calibragem', () => {
  const c = (id: string, data: string) => ({ id, data, km: 0, de: 0, dd: 0, te: 0, td: 0, estepe: 0 });
  it('avisa 30 dias após a mais recente, em qualquer ordem', () => {
    expect(todosLembretes([], [c('a', '2026-12-10'), c('b', '2026-11-01')])[0].data).toBe('2027-01-09');
    expect(todosLembretes([], [])).toEqual([]);
  });
  it('só julga a pressão quando há medida e referência', () => {
    expect([situacaoPneu(29, 30), situacaoPneu(26, 30), situacaoPneu(34, 30), situacaoPneu(0, 30), situacaoPneu(30, 0)]).toEqual(['ok', 'baixo', 'alto', '', '']);
  });
});
