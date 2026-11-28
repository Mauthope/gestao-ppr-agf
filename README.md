# AGF · PPR Líderes de Setor

Sistema enxuto de apuração do Programa de Participação nos Resultados (PPR) para **Líderes de Setor** da **AGF – Portas e Rodapés**, alimentado diretamente pelo formulário de controle de horas.

## Regras de Cálculo

1. **Produção por Horas (80% base)**:
   - Soma no mês as horas efetivas da equipe (`Horas Normais + Horas do Formulário − Faltas/Descontos`), descontando eventuais atrasos (`Chegou às`).
   - Divide pelo número de funcionários do setor para obter a **Média de Horas/Funcionário** e compara à base `220h` (`176h / 220h = 80,00%`).
   - Atingir `80%` paga **R$ 900,00**, crescendo progressivamente até **R$ 2.600,00** (`93%+`).
2. **Fontes de Bônus (teto +20%) e Trava Mínima**:
   - Inicia com 5 fontes (`Qualidade`, `Horas Extras`, `Faltas`, `Atrasos`, `Organização & 5S`) e permite adicionar novas fontes.
   - A soma dos bônus das fontes é limitada a **+20%** sobre o valor da produção.
   - Se **qualquer fonte** ficar abaixo do **mínimo aceitável**, o PPR total é **zerado (`R$ 0,00`)**, anulando inclusive o valor da produção.

## Execução Local

```bash
npm install
npm run dev
```

Validação de produção:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
