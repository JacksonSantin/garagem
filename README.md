# Garagem

App Android pessoal de manutenção e gastos, para um ou mais carros. Offline; os dados ficam no aparelho.

- Plano de revisão editável por carro; defeitos e recalls pesquisados para o VW up! 1.0 (`src/data/modelos.ts`).
- Carro em 3D: desmonte, toque no número da peça e registre serviços; cor por estado (em dia, atenção, trocar); calibragem dos pneus com histórico.
- Manutenções, despesas, alertas por data ou km, relatório mensal e histórico em imagem para a venda.
- Cada push na `main` gera um APK assinado em [Releases](https://github.com/JacksonSantin/garagem/releases/latest). No app: **Mais › Atualizações**.

```bash
npm install
npm run dev
npm test
```

Peças 3D: [Scitizia Parts 64](https://github.com/kayquer/scitizia-pecas-64), de Kayque Rotondo, CC0 1.0.
