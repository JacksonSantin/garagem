import { useEffect, useState } from 'react';
import { Share2 } from 'lucide-react';
import { useGaragem, atual, type CarroDados } from '../lib/store';
import { dataFmt, kmFmt, money } from '../lib/calc';
import { shareFile } from '../lib/native';

/** Desenha o histórico completo em uma imagem PNG (card + lista de manutenções). */
async function desenhar(d: CarroDados, preco: string): Promise<string> {
  const manut = [...d.manutencoes].sort((a, b) => b.data.localeCompare(a.data));
  const W = 1080;
  const topo = d.carro.foto ? 640 : 40;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = topo + 440 + Math.max(1, manut.length) * 104 + d.revisoes.length * 52;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0f1014';
  g.fillRect(0, 0, W, c.height);
  if (d.carro.foto) {
    const img = new Image();
    img.src = d.carro.foto;
    await img.decode();
    const k = Math.min(W / img.width, 600 / img.height);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, 600);
    g.clip();
    g.drawImage(img, (W - img.width * k) / 2, (600 - img.height * k) / 2, img.width * k, img.height * k);
    g.restore();
  }
  let y = topo;
  const texto = (t: string, size: number, color: string, gap: number, weight = 500) => {
    g.font = `${weight} ${size}px 'Manrope Variable', sans-serif`;
    g.fillStyle = color;
    y += gap;
    g.fillText(t, 60, y, W - 120);
  };
  texto('Garagem', 34, '#fa7d1e', 40, 700);
  texto(d.carro.nome, 52, '#fff', 66, 800);
  texto(`Ano ${d.carro.ano} · ${kmFmt(d.carro.km)}`, 32, '#9aa0ae', 50);
  texto(`Manutenções: ${manut.length} · ${money(manut.reduce((a, m) => a + m.valor, 0))} investidos`, 34, '#2fd39a', 62, 700);
  if (preco) texto(`Valor de venda: ${preco}`, 38, '#fff', 60, 800);
  texto('Histórico de manutenções', 36, '#fa7d1e', 80, 700);
  if (!manut.length) texto('Nenhuma manutenção registrada.', 30, '#9aa0ae', 60);
  for (const m of manut) {
    texto(m.titulo, 34, '#fff', 60, 700);
    texto([dataFmt(m.data), kmFmt(m.km), m.valor ? money(m.valor) : ''].filter(Boolean).join(' · '), 28, '#9aa0ae', 44);
  }
  for (const r of d.revisoes) texto(`✓ Revisão de ${kmFmt(r.km)} em ${dataFmt(r.data)}`, 30, '#2fd39a', 52);
  texto('Registros mantidos pelo proprietário.', 26, '#6c7280', 70);
  return c.toDataURL('image/png');
}

export function CompartilharScreen() {
  const s = useGaragem();
  const [preco, setPreco] = useState('');
  const [png, setPng] = useState('');

  useEffect(() => {
    let vivo = true;
    desenhar(atual(), preco)
      .then((u) => vivo && setPng(u))
      .catch(() => vivo && setPng(''));
    return () => {
      vivo = false;
    };
  }, [preco, s.carro, s.manutencoes, s.revisoes]);

  return (
    <>
      <h1>Histórico para venda</h1>
      {png && <img className="card preview" src={png} alt="Prévia do histórico do veículo" />}
      <label>
        Valor de venda (opcional)
        <input value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="R$ 00.000" />
      </label>
      <button className="btn btn-primary" disabled={!png} onClick={() => void shareFile('historico.png', png).catch(() => undefined)}>
        <Share2 size={17} /> Compartilhar imagem
      </button>
    </>
  );
}
