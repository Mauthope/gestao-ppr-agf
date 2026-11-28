# Gestão PPR — AGF Portas e Rodapés

Sistema guiado de apuração do Programa de Participação nos Resultados (PPR) da **AGF – Portas e Rodapés**, estruturado em passos intuitivos com explicação automática da origem de cada valor.

## Estrutura de Liderança Configurada

- **Setores Produtivos (Base 80% = R$ 900,00 até R$ 2.600,00 + até 20% bônus)**:
  1. **Expedição** — Líder **Andreia** (equipe de 12 pessoas)
  2. **Preparação / Pintura UV / Recobrimento** — Líder **Wilmar** (equipe de 16 pessoas)
  3. **Lustração / Pintura** — Líder **Tatiane** (equipe de 22 pessoas)
  4. **Almoxarifado / Usinagem** — Líder **Adriano** (equipe de 12 pessoas)
- **Qualidade — Líder Gabriel (Foco Invertido 80/20)**:
  - Avalia os 4 setores em **Retrabalho**, **Gestão de Quadros** e **5S**.
  - **80% Principal**: Índice de Qualidade da Fábrica (`40% Retrabalho + 35% 5S + 25% Quadros`, Base `80% = R$ 900,00`).
  - **+20% Bônus e Travas Mínimas**: Produção Média da Fábrica, Reclamação/Devolução de Cliente Externo, Auditorias/RNCs em Dia e Assiduidade Pessoal.
- **Líder Geral — Juceli (Escala Superior: Base 80% = R$ 1.200,00 até R$ 3.200,00 + até 20% bônus)**:
  - Calculado 100% automaticamente pela média integrada das **62 pessoas** dos 4 setores e pelas médias consolidadas das fontes da planta.

## Execução e Build

```bash
npm install
npm run dev
```

Validação:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
