import type { Categoria, Gasto, Lembrete, Manutencao, Revisao } from './types';

export const INTERVALO_KM = 10000;
export const INTERVALO_MESES = 6; // up! fabricado antes de 10/2016: revisão semestral

const br = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (v: number) => br.format(v);
export const kmFmt = (v: number) => `${v.toLocaleString('pt-BR')} km`;
/** Datas ficam como "AAAA-MM-DD"; montar o Date por partes evita o deslocamento de fuso. */
export const parseDia = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const isoDia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dataFmt = (iso: string) => (iso ? parseDia(iso).toLocaleDateString('pt-BR') : '');

/** Próxima revisão: o marco de 10 mil km seguinte à última concluída (ou o mais próximo do km atual). */
export function proximaRevisao(km: number, feitas: Revisao[], hoje = new Date()) {
  const ultima = feitas.reduce<Revisao | null>((a, r) => (!a || r.km > a.km ? r : a), null);
  const alvo = ultima ? ultima.km + INTERVALO_KM : Math.max(1, Math.ceil(km / INTERVALO_KM)) * INTERVALO_KM;
  const faltam = alvo - km;
  let prazo: Date | null = null;
  if (ultima) {
    prazo = parseDia(ultima.data);
    prazo.setMonth(prazo.getMonth() + INTERVALO_MESES);
  }
  const atrasada = faltam < 0 || (!!prazo && prazo < hoje);
  const perto = !atrasada && (faltam <= 1000 || (!!prazo && prazo.getTime() - hoje.getTime() <= 30 * 864e5));
  return { alvo, faltam, prazo: prazo ? isoDia(prazo) : '', status: atrasada ? 'atrasada' : perto ? 'perto' : 'em dia' } as const;
}

export interface Lancamento { categoria: Categoria; data: string; valor: number }

/** Manutenções entram no gasto como categoria "Manutenção", sem digitar duas vezes. */
export const lancamentos = (gastos: Gasto[], manut: Manutencao[]): Lancamento[] => [
  ...gastos,
  ...manut.filter((m) => m.valor > 0).map((m) => ({ categoria: 'Manutenção' as const, data: m.data, valor: m.valor })),
];

/** Resumo de um mês ("AAAA-MM"). */
export function resumoMes(todos: Lancamento[], mes: string) {
  const [y, m] = mes.split('-').map(Number);
  const anterior = isoDia(new Date(y, m - 2, 1)).slice(0, 7);
  const soma = (l: Lancamento[]) => Math.round(l.reduce((s, x) => s + x.valor, 0) * 100) / 100;
  const doMes = todos.filter((x) => x.data.startsWith(mes));
  const agrupar = (chave: (x: Lancamento) => string) => {
    const map = new Map<string, number>();
    for (const x of doMes) map.set(chave(x), (map.get(chave(x)) ?? 0) + x.valor);
    return [...map];
  };
  const total = soma(doMes);
  return {
    total,
    quantidade: doMes.length,
    ticket: doMes.length ? total / doMes.length : 0,
    diferenca: total - soma(todos.filter((x) => x.data.startsWith(anterior))),
    porDia: agrupar((x) => x.data).sort(([a], [b]) => a.localeCompare(b)),
    porCategoria: (agrupar((x) => x.categoria) as [Categoria, number][]).sort((a, b) => b[1] - a[1]),
  };
}

/** Avisos às 9h, 7 dias antes e no dia do vencimento; só os que ainda estão no futuro. */
export function notificacoes(lembretes: Lembrete[], agora: Date) {
  return lembretes
    .filter((l) => l.data)
    .flatMap((l) =>
      [7, 0].map((antes) => {
        const at = parseDia(l.data);
        at.setDate(at.getDate() - antes);
        at.setHours(9);
        return { at, title: l.titulo, body: antes ? `Vence em ${antes} dias (${dataFmt(l.data)})` : 'Vence hoje' };
      }),
    )
    .filter((n) => n.at > agora);
}

/** Lembretes que já pedem atenção, por data (7 dias) ou por km (1.000 km). */
export function vencendo(lembretes: Lembrete[], km: number, hoje = new Date()) {
  return lembretes.filter(
    (l) => (l.data && parseDia(l.data).getTime() - hoje.getTime() <= 7 * 864e5) || (l.km > 0 && l.km - km <= 1000),
  );
}
