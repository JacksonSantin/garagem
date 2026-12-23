export const SISTEMAS = ['Tudo', 'Motor', 'Freios', 'Rodas', 'Transmissão', 'Elétrica', 'Carroceria'] as const;
export type Sistema = (typeof SISTEMAS)[number];

export interface Peca { id: string; nome: string; sistema: Exclude<Sistema, 'Tudo'>; oque: string }

/** Peças do carro 3D. O `id` fica gravado nas manutenções: não renomear. */
export const PECAS: Peca[] = [
  { id: 'oleo', nome: 'Óleo e filtro', sistema: 'Motor', oque: 'Lubrifica o motor. É a troca mais frequente do carro.' },
  { id: 'motor', nome: 'Motor', sistema: 'Motor', oque: 'Bloco, cabeçote, coxins, sensores e injeção.' },
  { id: 'velas', nome: 'Velas de ignição', sistema: 'Motor', oque: 'Dão a faísca. Gastas, o carro falha e gasta mais.' },
  { id: 'correia', nome: 'Correias', sistema: 'Motor', oque: 'Correia dentada, tensor e Poly-V. Se a dentada romper, o motor pode quebrar.' },
  { id: 'filtro_ar', nome: 'Filtro de ar', sistema: 'Motor', oque: 'Limpa o ar que entra no motor.' },
  { id: 'radiador', nome: 'Radiador e líquido', sistema: 'Motor', oque: 'Controla a temperatura do motor.' },
  { id: 'bomba', nome: 'Bomba d’água', sistema: 'Motor', oque: 'Faz o líquido de arrefecimento circular.' },
  { id: 'combustivel', nome: 'Tanque e filtro de combustível', sistema: 'Motor', oque: 'Tanque, bomba e filtro de combustível.' },
  { id: 'escape', nome: 'Escapamento', sistema: 'Motor', oque: 'Coletor, catalisador e silencioso.' },
  { id: 'freio_d', nome: 'Freios dianteiros', sistema: 'Freios', oque: 'Discos, pastilhas e pinças.' },
  { id: 'freio_t', nome: 'Freios traseiros', sistema: 'Freios', oque: 'Tambores e lonas, ou discos em alguns modelos.' },
  { id: 'fluido', nome: 'Fluido de freio', sistema: 'Freios', oque: 'Absorve umidade com o tempo e precisa de troca periódica.' },
  { id: 'freio_mao', nome: 'Freio de mão', sistema: 'Freios', oque: 'Alavanca e cabo.' },
  { id: 'pneus', nome: 'Pneus e rodas', sistema: 'Rodas', oque: 'Calibragem, rodízio, alinhamento e balanceamento.' },
  { id: 'susp_d', nome: 'Suspensão dianteira', sistema: 'Rodas', oque: 'Amortecedores, molas, bandejas e buchas.' },
  { id: 'susp_t', nome: 'Suspensão traseira', sistema: 'Rodas', oque: 'Amortecedores, molas e eixo traseiro.' },
  { id: 'direcao', nome: 'Direção', sistema: 'Rodas', oque: 'Caixa de direção, terminais e barras.' },
  { id: 'cambio', nome: 'Câmbio', sistema: 'Transmissão', oque: 'Caixa de marchas e óleo do câmbio.' },
  { id: 'embreagem', nome: 'Embreagem', sistema: 'Transmissão', oque: 'Disco, platô e rolamento.' },
  { id: 'semieixo', nome: 'Semieixos e homocinéticas', sistema: 'Transmissão', oque: 'Levam a força do câmbio às rodas. Verifique as coifas.' },
  { id: 'bateria', nome: 'Bateria', sistema: 'Elétrica', oque: 'Alimenta a partida e a parte elétrica.' },
  { id: 'luzes', nome: 'Faróis e lanternas', sistema: 'Elétrica', oque: 'Lâmpadas, faróis, lanternas e setas.' },
  { id: 'volante', nome: 'Volante e airbag', sistema: 'Elétrica', oque: 'Volante, buzina e airbag do motorista.' },
  { id: 'ar', nome: 'Ar-condicionado e filtro de cabine', sistema: 'Elétrica', oque: 'Filtro de pólen, gás e ventilação.' },
  { id: 'palhetas', nome: 'Palhetas', sistema: 'Carroceria', oque: 'Limpadores do para-brisa.' },
  { id: 'lataria', nome: 'Lataria, portas e vidros', sistema: 'Carroceria', oque: 'Pintura, portas, fechaduras, vidros e bancos.' },
];

export const nomePeca = (id?: string) => PECAS.find((p) => p.id === id)?.nome ?? '';
