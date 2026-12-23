import { Form } from './ui';
import { useStore } from '../lib/store';
import { MODELOS_NOMES, type Carro } from '../lib/types';

const NOVO = {
  apelido: '', ano: 0, km: 0, foto: '', modelo: 'Genérico',
  intervaloKm: 0, intervaloMeses: 0, substituir: '', inspecionar: '', specs: '', psiDiant: 0, psiTras: 0, airbagOk: false,
} as const;

/** Cadastro e edição de carro. Sem `id` cria um novo. */
export function CarroForm({ carro, onClose }: { carro: Partial<Carro>; onClose: () => void }) {
  const { salvarCarro, removerCarro, carros } = useStore();
  return (
    <Form<Carro>
      title={carro.id ? 'Editar carro' : 'Novo carro'}
      campos={[
        { name: 'nome', label: 'Carro (marca e modelo)', required: true },
        { name: 'ano', label: 'Ano', type: 'number', required: true },
        { name: 'km', label: 'Km atual', type: 'number' },
        { name: 'apelido', label: 'Seu nome' },
        { name: 'modelo', label: 'Dados prontos (plano, defeitos, recalls)', options: MODELOS_NOMES },
        { name: 'psiDiant', label: 'Pneus dianteiros (psi) — veja a etiqueta do carro', type: 'number' },
        { name: 'psiTras', label: 'Pneus traseiros (psi)', type: 'number' },
        { name: 'intervaloKm', label: 'Revisão a cada (km) — vazio usa o padrão', type: 'number' },
        { name: 'intervaloMeses', label: 'Revisão a cada (meses) — vazio usa o padrão', type: 'number' },
        { name: 'substituir', label: 'Itens a substituir, um por linha — vazio usa o padrão', type: 'textarea' },
        { name: 'inspecionar', label: 'Itens a inspecionar, um por linha — vazio usa o padrão', type: 'textarea' },
        { name: 'specs', label: 'Especificações (óleo, pneus…) — vazio usa o padrão', type: 'textarea' },
      ]}
      item={carro}
      onSave={(c) => salvarCarro({ ...NOVO, ...c })}
      onDelete={carros.length > 1 ? removerCarro : undefined}
      aviso={`Excluir ${carro.nome} e TODO o histórico dele? Não há como desfazer.`}
      onClose={onClose}
    />
  );
}
