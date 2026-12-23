// Padrões por modelo; tudo que o usuário preencher no carro tem prioridade.
// Dados do VW up! 1.0 MPI 2015: pesquisa de 23/12/2026. O livrete "Manutenção e garantia" de 2015 não foi
// encontrado: a lista por km é uma composição, não a tabela oficial da montadora.
import type { Carro } from '../lib/types';

const OPINAUTOS = 'https://www.opinautos.com.br/volkswagen/up/defeitos';
const CARROCLUB = 'https://www.carroclub.com.br/carros/volkswagen/up/2015/opiniao-do-dono/';

const NOTA_UP =
  'Plano de referência, não é a tabela oficial de 2015. Montado com o manual VW de 2019 e fontes de terceiros; confira no seu livrete "Manutenção e garantia".';

const ESPEC_UP: [string, string][] = [
  ['Óleo', '5W40, norma VW 508 88 · 3,3 L com filtro'],
  ['Fluido de freio', 'DOT 4'],
  ['Arrefecimento', 'Água potável + 40% a 60% de aditivo VW'],
  ['Velas', 'VW 04C 905 607'],
  ['Tanque', 'cerca de 50 L'],
  ['Pneus', 'Calibragem na etiqueta da portinhola do tanque'],
];

function itensUp(km: number): { substituir: string[]; inspecionar: string[] } {
  const velas = km % 40000 === 0;
  const correia = km % 120000 === 0;
  return {
    substituir: [
      'Óleo do motor',
      'Filtro de óleo',
      ...(velas ? ['Velas de ignição (40 mil km ou 4 anos)'] : []),
      ...(correia ? ['Correia dentada e tensor (120 mil km ou 4,5 anos)', 'Correia Poly-V'] : []),
    ],
    inspecionar: [
      'Fluido de freio (trocar a cada 2 anos)',
      'Líquido de arrefecimento (nível e cor)',
      'Filtro de ar do motor',
      'Filtro de combustível',
      'Filtro de pólen',
      ...(correia ? [] : ['Correia dentada e Poly-V (limite: 120 mil km ou 4,5 anos)']),
      'Pastilhas, discos e sistema de freio',
      'Pneus e calibragem',
      'Amortecedores, molas e coifas',
      'Direção',
      'Escapamento',
      'Bateria, luzes, buzina e palhetas',
    ],
  };
}

const PROBLEMAS_UP = [
  { peca: 'bomba', titulo: 'Vazamento na bomba d’água', sintoma: 'Nível do líquido de arrefecimento cai.', solucao: 'Trocar juntas ou a bomba. Trocar só a borracha voltou a vazar em um caso.', km: 'Relatos entre 20 mil e 45 mil km (versões e anos variados)', fonte: 'https://www.vwupclube.com.br/thread-3164.html' },
  { peca: 'radiador', titulo: 'Radiador com vazamento', sintoma: 'Reservatório baixa sem poça no chão; luz de nível acende.', solucao: 'Troca do radiador.', km: 'Sem dado de km', fonte: 'https://www.vwupclube.com.br/thread-4370.html' },
  { peca: 'motor', titulo: 'Luz de injeção e sonda lambda', sintoma: 'Luz de injeção volta a acender (1.0 2014).', solucao: 'Sem solução relatada; trocar a sonda não resolveu.', km: '1 relato aos 152 mil km', fonte: OPINAUTOS },
  { peca: 'portas', titulo: 'Porta e porta-malas', sintoma: 'Porta do passageiro não trava; porta-malas não abre.', solucao: 'Sem solução relatada.', km: '1 relato aos 113 mil km', fonte: OPINAUTOS },
  { peca: 'combustivel', titulo: 'Não pega e cheiro de gasolina', sintoma: 'Não dá partida, sem força, cheiro forte de combustível.', solucao: 'Sem solução relatada. Com cheiro de gasolina, não insista na partida: chame socorro.', km: '1 relato aos 148 mil km', fonte: OPINAUTOS },
  { peca: 'embreagem', titulo: 'Ruído na embreagem', sintoma: 'Ruído ou rangido ao usar a embreagem.', solucao: 'Sem solução relatada.', km: 'Sem dado de km', fonte: CARROCLUB },
  { peca: 'motor', titulo: 'Motor falha ou morre', sintoma: 'Falhas ou motor apaga.', solucao: 'O dono atribuiu a combustível ruim.', km: '1 relato aos 86 mil km', fonte: CARROCLUB },
  { peca: 'motor', titulo: 'Vibração na arrancada', sintoma: 'Vibração e ruído ao arrancar (high up! 2014).', solucao: 'Era uma pedra presa no coxim inferior; remover.', km: '1 relato aos 18 mil km', fonte: 'https://www.car.blog.br/2014/11/volkswagen-up-vibracoes-e-ruidos-no.html' },
];

const RECALLS_UP = [
  { titulo: 'URGENTE: airbag do motorista (Takata, 2023)', detalhe: 'Risco de morte por estilhaços. Fabricados de 19/04/2013 a 17/02/2017, chassi ET500001 a HT561376 (não sequencial). Um 2015 muito provavelmente está incluído. Reparo gratuito.', fonte: 'https://www.autossegredos.com.br/marcas/volkswagen-marcas/airbags-mortais-vw-faz-recall-up-modelos-2014-2015-2016-e-2017/' },
  { titulo: 'Tampa do tanque (2016)', detalhe: 'Vazamento e incêndio em capotamento. Fabricados de 19/04/2013 a 29/01/2015, chassi ET500026 a FT583266.', fonte: 'https://www.icarros.com.br/noticias/manutencao-e-servicos/volkswagen-convoca-up-devido-a-duas-falhas/21708.html' },
  { titulo: 'Software das setas traseiras (2016)', detalhe: 'Fabricados de 19/04/2013 a 10/09/2014, chassi ET500026 a FT552997.', fonte: 'https://guiacarros.com.br/recall/1210-volkswagen-up' },
];

export interface ManualPdf {
  titulo: string;
  url: string;
  /** Folhas do PDF antes da página impressa 1. */
  capa: number;
  /** Nome e página impressa. */
  capitulos: [string, number][];
}

// Edição 153.5B1.BUP.66, da página oficial: vw.com.br › Manuais. Vale só para o ano-modelo 2015.
const MANUAL_UP_2015: ManualPdf = {
  titulo: 'Manual do up! 2015',
  url: 'https://www.vw.com.br/idhub/content/dam/onehub_pkw/importers/br/literatura-de-bordo/manual-up/MY%202015_153.5B1.BUP.66.pdf',
  capa: 2,
  capitulos: [
    ['Índice completo', 2],
    ['Vista geral do veículo', 6],
    ['Luzes de advertência e de controle', 15],
    ['Instrumentos', 17],
    ['Sistema de informações', 21],
    ['Dados técnicos', 27],
    ['Chaves e travamento', 32],
    ['Portas, tampa traseira e vidros', 43],
    ['Bancos', 48],
    ['Cintos de segurança', 55],
    ['Airbag', 66],
    ['Crianças no veículo', 71],
    ['Luzes, limpadores e espelhos', 81],
    ['Bagagem e reboque', 93],
    ['Porta-objetos e tomada', 109],
    ['Ligar e desligar o motor', 118],
    ['Marchas', 123],
    ['Frear e estacionar', 132],
    ['Direção', 143],
    ['Sensor de estacionamento', 145],
    ['Ar-condicionado e ventilação', 149],
    ['Abastecimento e combustível', 155],
    ['Compartimento do motor', 163],
    ['Óleo do motor', 168],
    ['Líquido de arrefecimento', 173],
    ['Bateria', 179],
    ['Limpeza e conservação', 184],
    ['Rodas e pneus', 199],
    ['Perguntas e respostas', 230],
    ['Emergência', 232],
    ['Troca de roda', 243],
    ['Fusíveis', 249],
    ['Troca de lâmpadas', 255],
    ['Partida auxiliar', 264],
    ['Puxar e rebocar', 267],
    ['Índice de A a Z', 272],
  ],
};

const GENERICO = {
  nota: 'Lista genérica. Ajuste os itens e os intervalos conforme o manual do carro (Mais › editar o carro).',
  intervalo: { km: 10000, meses: 12 },
  itens: (_km: number) => ({
    substituir: ['Óleo do motor', 'Filtro de óleo'],
    inspecionar: [
      'Filtros de ar, combustível e cabine',
      'Fluido de freio',
      'Líquido de arrefecimento',
      'Correias',
      'Velas',
      'Pastilhas, discos e sistema de freio',
      'Pneus e calibragem',
      'Suspensão e direção',
      'Bateria, luzes e palhetas',
    ],
  }),
  specs: '',
  problemas: [] as typeof PROBLEMAS_UP,
  recalls: [] as typeof RECALLS_UP,
  manual: undefined as ManualPdf | undefined,
  alerta: undefined as { peca: string; titulo: string; texto: string } | undefined,
};

const linhas = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);

export function modeloDe(carro: Carro): typeof GENERICO {
  const base: typeof GENERICO =
    carro.modelo !== 'VW up! 1.0'
      ? GENERICO
      : {
          nota: NOTA_UP,
          // up! fabricado antes de 10/2016: revisão semestral.
          intervalo: { km: 10000, meses: carro.ano < 2017 ? 6 : 12 },
          itens: itensUp,
          specs: ESPEC_UP.map(([n, v]) => `${n}: ${v}`).join('\n'),
          problemas: PROBLEMAS_UP,
          recalls: RECALLS_UP,
          manual: carro.ano === 2015 ? MANUAL_UP_2015 : undefined,
          alerta:
            carro.ano >= 2013 && carro.ano <= 2017
              ? { peca: 'airbag', titulo: 'Recall do airbag: risco de morte', texto: 'Confira o chassi na VW: 0800 019 8866' }
              : undefined,
        };
  const sub = linhas(carro.substituir);
  const insp = linhas(carro.inspecionar);
  return {
    ...base,
    intervalo: { km: carro.intervaloKm || base.intervalo.km, meses: carro.intervaloMeses || base.intervalo.meses },
    specs: carro.specs || base.specs,
    nota: sub.length || insp.length ? 'Lista definida por você.' : base.nota,
    itens: (km) => {
      const padrao = base.itens(km);
      return { substituir: sub.length ? sub : padrao.substituir, inspecionar: insp.length ? insp : padrao.inspecionar };
    },
  };
}
