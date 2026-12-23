import { useEffect, useState } from 'react';
import { ArrowLeft, Box, Car, Menu, TriangleAlert, Wallet, Wrench } from 'lucide-react';
import { CarroScreen } from './screens/Carro';
import { RevisaoScreen } from './screens/Revisao';
import { ProblemasScreen } from './screens/Problemas';
import { GastosScreen } from './screens/Gastos';
import { MaisScreen } from './screens/Mais';
import { CompartilharScreen } from './screens/Compartilhar';
import { onBackButton, syncNotifications } from './lib/native';
import { useStore } from './lib/store';
import { todosLembretes } from './lib/calc';
import { PecasScreen } from './screens/Pecas';

const NAV = [
  ['carro', 'Meu Carro', Car],
  ['pecas', 'Peças 3D', Box],
  ['revisao', 'Revisão', Wrench],
  ['problemas', 'Problemas', TriangleAlert],
  ['gastos', 'Gastos', Wallet],
  ['mais', 'Mais', Menu],
] as const;
export type Tela = (typeof NAV)[number][0] | 'compartilhar';

export default function App() {
  const [tela, setTela] = useState<Tela>('carro');
  // Texto serializado: só reagenda quando algum lembrete muda de fato.
  const lembretes = useStore((s) =>
    JSON.stringify(s.carros.flatMap((c) => todosLembretes(c.lembretes, c.calibragens).map((l) => (s.carros.length > 1 ? { ...l, titulo: `${c.carro.nome}: ${l.titulo}` } : l)))),
  );

  useEffect(() => {
    void syncNotifications(JSON.parse(lembretes))
      .then((ok) => ok || alert('Permita as notificações do Garagem para receber os alertas por data.'))
      .catch(() => undefined);
  }, [lembretes]);

  // Chaves obrigatórias: no Chrome novo scrollTo devolve uma Promise, que o React tentaria chamar como limpeza.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tela]);

  // Voltar do Android: fecha o formulário aberto, depois volta à tela inicial, depois sai.
  useEffect(
    () =>
      onBackButton(() => {
        const aberto = document.querySelector('dialog[open]') as HTMLDialogElement | null;
        if (aberto) aberto.close();
        else if (tela !== 'carro') setTela('carro');
        else return false;
        return true;
      }),
    [tela],
  );

  return (
    <>
      <main>
        {tela === 'compartilhar' && (
          <button className="icon" onClick={() => setTela('carro')} aria-label="Voltar">
            <ArrowLeft size={18} />
          </button>
        )}
        {tela === 'carro' && <CarroScreen ir={setTela} />}
        {tela === 'pecas' && <PecasScreen />}
        {tela === 'revisao' && <RevisaoScreen />}
        {tela === 'problemas' && <ProblemasScreen />}
        {tela === 'gastos' && <GastosScreen />}
        {tela === 'mais' && <MaisScreen ir={setTela} />}
        {tela === 'compartilhar' && <CompartilharScreen />}
      </main>
      <nav aria-label="Principal">
        {NAV.map(([id, label, Icon]) => (
          <button key={id} aria-current={tela === id ? 'page' : undefined} onClick={() => setTela(id)}>
            <Icon size={21} />
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
