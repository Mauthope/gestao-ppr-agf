import ExcelJS from "exceljs";
import {
  calcularCapacidadeMaximaPortas,
  calcularHorasApontamento,
  formatMinutosDuracao,
  LABELS_TIPO_APONTAMENTO,
  portasNecessariasParaFaixa,
  resolverTipoApontamento,
} from "@/services/pprCalculator";
import type {
  ApontamentoFormularioHoras,
  AvaliacaoFonteResultado,
  PPRDatabaseState,
  ResultadoLiderGeral,
  ResultadoLiderQualidade,
  ResultadoSetorLider,
} from "@/types/ppr";

const AGF_GREEN = "FF009944";
const HEADER_DARK = "FF0F172A";
const ZEBRA_BG = "FFF8FAFC";
const TOTAL_BG = "FFECFDF5";
const ROSE_TEXT = "FFBE123C";
const GREEN_TEXT = "FF007A36";
const BORDER_COLOR = "FFCBD5E1";

function thinBorder(): Partial<ExcelJS.Borders> {
  return {
    top: { style: "thin", color: { argb: BORDER_COLOR } },
    left: { style: "thin", color: { argb: BORDER_COLOR } },
    bottom: { style: "thin", color: { argb: BORDER_COLOR } },
    right: { style: "thin", color: { argb: BORDER_COLOR } },
  };
}

function triggerXlsxDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([new Uint8Array(buffer)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function gerarWorkbookConsolidadoPPR(params: {
  state: PPRDatabaseState;
  resultadosSetores: ResultadoSetorLider[];
  resultadoQualidade: ResultadoLiderQualidade;
  resultadoGeral: ResultadoLiderGeral;
  totalFolhaMes: number;
}): Promise<ArrayBuffer> {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
  } = params;

  const wb = new ExcelJS.Workbook();
  wb.creator = "AGF Portas e Rodapés — Gestão PRR";
  wb.created = new Date();

  const capMax = calcularCapacidadeMaximaPortas(state.metaPortasMes);

  // =========================================================================
  // ABA 1: RESUMO DE PAGAMENTO DOS 6 LÍDERES
  // =========================================================================
  const wsResumo = wb.addWorksheet("Resumo Líderes", {
    views: [{ state: "frozen", ySplit: 5 }],
  });

  wsResumo.mergeCells("A1:O1");
  const titleCell = wsResumo.getCell("A1");
  titleCell.value = `AGF PORTAS E RODAPÉS — DEMONSTRATIVO CONSOLIDADO DE PAGAMENTO PRR (LÍDERES) · ${state.competenciaAtual}`;
  titleCell.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AGF_GREEN } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsResumo.getRow(1).height = 28;

  wsResumo.mergeCells("A2:O2");
  const subCell = wsResumo.getCell("A2");
  subCell.value = `Meta Padrão (80%): ${state.metaPortasMes} portas  |  Capacidade Máxima (100%): ${capMax} portas  |  Produção Real: ${state.portasProduzidasMes} portas  |  Indicadores Progressivos: -20% até +20% cada (-100% zera · +100% dobra)`;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF334155" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsResumo.getRow(2).height = 20;

  wsResumo.getRow(3).height = 8;

  const headersResumo = [
    "Competência",
    "Perfil",
    "Líder",
    "Área / Setor",
    "Equipe",
    "Meta (80%)",
    "Produzidas",
    "Horas Extras (h)",
    "Penalidade HE (Portas)",
    "Portas Líquidas",
    "Eficiência (≤100%)",
    "Faixa",
    "Prêmio Base (R$)",
    "Saldo Indic. (R$)",
    "PRR Final a Pagar (R$)",
  ];

  const headerRow = wsResumo.getRow(5);
  headerRow.values = headersResumo;
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_DARK } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = thinBorder();
  });

  interface LiderRowInput {
    perfil: string;
    lider: string;
    area: string;
    equipe: string;
    meta: number | string;
    produzidas: number | string;
    horasExtras: number | string;
    penalidadeHE: number | string;
    liquidas: number | string;
    eficienciaPct: number;
    faixa: string;
    premioBase: number;
    saldoPct: number;
    valorSaldoIndicadores: number;
    premioFinal: number;
    avaliacoes: AvaliacaoFonteResultado[];
  }

  const fp = resultadoGeral.funilPlanta;
  const lideresDados: LiderRowInput[] = [
    {
      perfil: "Líder Geral",
      lider: resultadoGeral.config.liderNome,
      area: "Coordenação Geral (Planta)",
      equipe: `${fp.qtdFuncionarios} pessoas`,
      meta: fp.metaPortas,
      produzidas: fp.portasProduzidas,
      horasExtras: fp.horasExtrasConsideradas,
      penalidadeHE: -fp.portasPenalidadeHE,
      liquidas: fp.portasLiquidasPPR,
      eficienciaPct: resultadoGeral.eficienciaPlantaPct / 100,
      faixa: resultadoGeral.faixaAtingidaLabel,
      premioBase: resultadoGeral.premioBaseProducao,
      saldoPct: resultadoGeral.saldoIndicadoresPct,
      valorSaldoIndicadores: resultadoGeral.valorSaldoIndicadores,
      premioFinal: resultadoGeral.premioFinal,
      avaliacoes: resultadoGeral.avaliacoesFontes,
    },
    {
      perfil: "Qualidade",
      lider: resultadoQualidade.config.liderNome,
      area: `${resultadoQualidade.config.setorNome} (Auditoria)`,
      equipe: `${state.setores.length} setores`,
      meta: "-",
      produzidas: "Auditoria",
      horasExtras: "-",
      penalidadeHE: "-",
      liquidas: "-",
      eficienciaPct: resultadoQualidade.indiceQualidadePct / 100,
      faixa: resultadoQualidade.faixaAtingidaLabel,
      premioBase: resultadoQualidade.premioBaseQualidade,
      saldoPct: resultadoQualidade.saldoIndicadoresPct,
      valorSaldoIndicadores: resultadoQualidade.valorSaldoIndicadores,
      premioFinal: resultadoQualidade.premioFinal,
      avaliacoes: resultadoQualidade.avaliacoesFontes,
    },
    ...resultadosSetores.map((r) => ({
      perfil: "Líder de Setor",
      lider: r.setor.liderNome,
      area: r.setor.nome,
      equipe: `${r.qtdFuncionarios} pessoas`,
      meta: r.funil.metaPortas,
      produzidas: r.funil.portasProduzidas,
      horasExtras: r.funil.horasExtrasConsideradas,
      penalidadeHE: -r.funil.portasPenalidadeHE,
      liquidas: r.funil.portasLiquidasPPR,
      eficienciaPct: r.eficienciaPct / 100,
      faixa: r.faixaAtingidaLabel,
      premioBase: r.premioBaseProducao,
      saldoPct: r.saldoIndicadoresPct,
      valorSaldoIndicadores: r.valorSaldoIndicadores,
      premioFinal: r.premioFinal,
      avaliacoes: r.avaliacoesFontes,
    })),
  ];

  let somaBase = 0;
  let somaSaldo = 0;

  lideresDados.forEach((item, idx) => {
    somaBase += item.premioBase;
    somaSaldo += item.valorSaldoIndicadores;
    const row = wsResumo.addRow([
      state.competenciaAtual,
      item.perfil,
      item.lider,
      item.area,
      item.equipe,
      item.meta,
      item.produzidas,
      item.horasExtras,
      item.penalidadeHE,
      item.liquidas,
      item.eficienciaPct,
      item.faixa,
      item.premioBase,
      item.valorSaldoIndicadores,
      item.premioFinal,
    ]);
    row.height = 22;
    const zebra = idx % 2 === 1;

    row.eachCell((cell, colNum) => {
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
      if (zebra) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      }
      cell.border = thinBorder();
      cell.alignment = {
        vertical: "middle",
        horizontal:
          colNum <= 5
            ? colNum === 1 || colNum === 2
              ? "center"
              : "left"
            : colNum === 12
              ? "center"
              : "right",
      };
    });

    if (typeof item.meta === "number") row.getCell(6).numFmt = "#,##0";
    if (typeof item.produzidas === "number") row.getCell(7).numFmt = "#,##0";
    if (typeof item.horasExtras === "number") row.getCell(8).numFmt = "#,##0.0";
    if (typeof item.penalidadeHE === "number") {
      row.getCell(9).numFmt = "#,##0.0";
      if (item.penalidadeHE < 0) {
        row.getCell(9).font = { name: "Calibri", size: 10, bold: true, color: { argb: ROSE_TEXT } };
      }
    }
    if (typeof item.liquidas === "number") {
      row.getCell(10).numFmt = "#,##0.0";
      row.getCell(10).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    }
    row.getCell(11).numFmt = "0.0%";
    row.getCell(12).font = { name: "Calibri", size: 10, bold: true };
    row.getCell(13).numFmt = '"R$ "#,##0.00';
    row.getCell(14).numFmt = '"R$ "#,##0.00';
    if (item.valorSaldoIndicadores < 0) {
      row.getCell(14).font = { name: "Calibri", size: 10, bold: true, color: { argb: ROSE_TEXT } };
    } else if (item.valorSaldoIndicadores > 0) {
      row.getCell(14).font = { name: "Calibri", size: 10, bold: true, color: { argb: GREEN_TEXT } };
    }
    row.getCell(15).numFmt = '"R$ "#,##0.00';
    row.getCell(15).font = { name: "Calibri", size: 11, bold: true, color: { argb: GREEN_TEXT } };
  });

  const totalRow = wsResumo.addRow([
    "",
    "",
    "",
    `TOTAL FOLHA PRR (${lideresDados.length} LÍDERES)`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    Number(somaBase.toFixed(2)),
    Number(somaSaldo.toFixed(2)),
    totalFolhaMes,
  ]);
  totalRow.height = 26;
  totalRow.eachCell((cell, colNum) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TOTAL_BG } };
    cell.border = thinBorder();
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: {
        argb:
          colNum === 15
            ? GREEN_TEXT
            : colNum === 14 && somaSaldo < 0
              ? ROSE_TEXT
              : colNum === 14 && somaSaldo > 0
                ? GREEN_TEXT
                : "FF0F172A",
      },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: colNum <= 5 ? "left" : "right",
    };
  });
  totalRow.getCell(13).numFmt = '"R$ "#,##0.00';
  totalRow.getCell(14).numFmt = '"R$ "#,##0.00';
  totalRow.getCell(15).numFmt = '"R$ "#,##0.00';

  wsResumo.columns = [
    { width: 13 },
    { width: 15 },
    { width: 16 },
    { width: 32 },
    { width: 14 },
    { width: 12 },
    { width: 12 },
    { width: 15 },
    { width: 18 },
    { width: 15 },
    { width: 16 },
    { width: 10 },
    { width: 16 },
    { width: 16 },
    { width: 20 },
  ];

  // =========================================================================
  // ABA 2: DETALHAMENTO DOS INDICADORES PROGRESSIVOS
  // =========================================================================
  const wsInd = wb.addWorksheet("Indicadores Progressivos", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  wsInd.mergeCells("A1:I1");
  const indTitle = wsInd.getCell("A1");
  indTitle.value = `DETALHAMENTO DOS INDICADORES PROGRESSIVOS (-20% A +20% CADA) — ${state.competenciaAtual}`;
  indTitle.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FFFFFFFF" } };
  indTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AGF_GREEN } };
  indTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsInd.getRow(1).height = 26;

  wsInd.mergeCells("A2:I2");
  wsInd.getCell("A2").value =
    "Regra Progressiva Simétrica: Meta Exata = 0%  |  Acima da Meta = bônus (+5% até +20% nos setores; +25% na Qualidade · teto +100% dobra)  |  Abaixo = desconto (-5% até -20%/-25% · teto -100% zera).";
  wsInd.getCell("A2").font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF334155" } };
  wsInd.getRow(2).height = 18;

  const indHeader = wsInd.getRow(4);
  indHeader.values = [
    "Líder",
    "Área / Setor",
    "Indicador",
    "Apurado",
    "Meta Esperada",
    "Situação",
    "Faixa Atingida",
    "% Variação (+/-)",
    "Impacto (R$)",
  ];
  indHeader.height = 24;
  indHeader.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_DARK } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = thinBorder();
  });

  lideresDados.forEach((item) => {
    item.avaliacoes.forEach((av) => {
      const op = av.fonte.direcao === "menor" ? "≤" : "≥";
      const situacaoLabel =
        av.status === "bonificado"
          ? "Bonificado (Progressivo)"
          : av.status === "ok"
            ? "Na Meta (0%)"
            : "Penalizado (Progressivo)";
      const variacaoPct =
        av.status === "bonificado"
          ? av.bonusAplicadoPct / 100
          : av.status === "ok"
            ? 0
            : -(av.penalidadeAplicadaPct / 100);
      const impactoReais =
        av.status === "bonificado"
          ? av.valorBonusReais
          : av.status === "ok"
            ? 0
            : -av.valorPenalidadeReais;
      const row = wsInd.addRow([
        item.lider,
        item.area,
        av.fonte.nome,
        `${av.valorApurado}${av.fonte.unidade}`,
        `${op} ${av.fonte.metaAlvo}${av.fonte.unidade}`,
        situacaoLabel,
        av.faixaAtingidaLabel,
        variacaoPct,
        impactoReais,
      ]);
      row.height = 20;
      row.eachCell((cell, colNum) => {
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
        cell.border = thinBorder();
        cell.alignment = {
          vertical: "middle",
          horizontal:
            colNum <= 3
              ? "left"
              : colNum === 6 || colNum === 7
                ? "center"
                : "right",
        };
      });
      row.getCell(8).numFmt = "+0.0%;-0.0%;0.0%";
      row.getCell(9).numFmt = '"R$ "#,##0.00';
      if (av.status === "penalizado") {
        row.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: ROSE_TEXT } };
        row.getCell(7).font = { name: "Calibri", size: 10, bold: true, color: { argb: ROSE_TEXT } };
        row.getCell(8).font = { name: "Calibri", size: 10, bold: true, color: { argb: ROSE_TEXT } };
        row.getCell(9).font = { name: "Calibri", size: 10, bold: true, color: { argb: ROSE_TEXT } };
      } else if (av.status === "bonificado") {
        row.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: GREEN_TEXT } };
        row.getCell(7).font = { name: "Calibri", size: 10, bold: true, color: { argb: GREEN_TEXT } };
        row.getCell(8).font = { name: "Calibri", size: 10, bold: true, color: { argb: GREEN_TEXT } };
        row.getCell(9).font = { name: "Calibri", size: 10, bold: true, color: { argb: GREEN_TEXT } };
      } else {
        row.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF334155" } };
      }
    });
  });

  wsInd.columns = [
    { width: 16 },
    { width: 32 },
    { width: 28 },
    { width: 14 },
    { width: 16 },
    { width: 22 },
    { width: 18 },
    { width: 15 },
    { width: 16 },
  ];

  // =========================================================================
  // ABA 3: TABELAS DE 22 FAIXAS & RÉGUA DE PORTAS
  // =========================================================================
  const wsTab = wb.addWorksheet("Tabelas 22 Faixas", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  wsTab.mergeCells("A1:E1");
  wsTab.getCell("A1").value = `TABELAS DE 22 FAIXAS (72% A 93%+) — META 80% = ${state.metaPortasMes} PORTAS | CAPACIDADE 100% = ${capMax} PORTAS`;
  wsTab.getCell("A1").font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  wsTab.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: AGF_GREEN } };
  wsTab.getCell("A1").alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsTab.getRow(1).height = 24;

  const tabHeader = wsTab.getRow(4);
  tabHeader.values = [
    "Faixa (% Capacidade)",
    "Portas Líquidas Exigidas",
    "Líder de Setor & Qualidade (R$)",
    `Líder Geral · ${state.liderGeral.liderNome} (R$)`,
    "Referência",
  ];
  tabHeader.height = 24;
  tabHeader.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_DARK } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = thinBorder();
  });

  state.faixasProducaoSetor.forEach((fs) => {
    const fg = state.faixasProducaoGeral.find(
      (g) => g.eficiencia === fs.eficiencia
    );
    const portasNec = portasNecessariasParaFaixa(
      fs.eficiencia,
      state.metaPortasMes
    );
    const row = wsTab.addRow([
      `${fs.eficiencia}%${fs.eficiencia === 93 ? "+" : ""}`,
      `${portasNec}${fs.eficiencia === 93 ? "+" : ""} portas`,
      fs.premio,
      fg?.premio ?? 0,
      fs.eficiencia === 80
        ? "META PADRÃO (80% da Capacidade)"
        : fs.eficiencia === 93
          ? "Teto da Tabela (até 100% Capacidade)"
          : fs.eficiencia > 80
            ? "Superação (margem 80%→100%)"
            : "Abaixo da Meta",
    ]);
    row.height = 20;
    row.eachCell((cell, colNum) => {
      cell.font = {
        name: "Calibri",
        size: 10,
        bold: Boolean(fs.destaque),
        color: { argb: "FF0F172A" },
      };
      if (fs.destaque) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
      }
      cell.border = thinBorder();
      cell.alignment = {
        vertical: "middle",
        horizontal:
          colNum === 1 ? "center" : colNum === 5 ? "left" : "right",
      };
    });
    row.getCell(3).numFmt = '"R$ "#,##0.00';
    row.getCell(4).numFmt = '"R$ "#,##0.00';
  });

  wsTab.columns = [
    { width: 22 },
    { width: 24 },
    { width: 28 },
    { width: 28 },
    { width: 34 },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}

export async function exportarConsolidadoPPRXlsx(params: {
  state: PPRDatabaseState;
  resultadosSetores: ResultadoSetorLider[];
  resultadoQualidade: ResultadoLiderQualidade;
  resultadoGeral: ResultadoLiderGeral;
  totalFolhaMes: number;
}): Promise<void> {
  const buffer = await gerarWorkbookConsolidadoPPR(params);
  triggerXlsxDownload(
    buffer,
    `consolidado-prr-lideres-agf-${params.state.competenciaAtual}.xlsx`
  );
}

export async function gerarWorkbookRelatorioHoras(params: {
  state: PPRDatabaseState;
  filtrados: ApontamentoFormularioHoras[];
  setorNome: string;
  liderNome: string;
}): Promise<ArrayBuffer> {
  const { state, filtrados, setorNome, liderNome } = params;
  const horasDia = state.horasPadraoDia ?? 8;

  const wb = new ExcelJS.Workbook();
  wb.creator = "AGF Portas e Rodapés — Gestão PRR";
  wb.created = new Date();

  const wsDet = wb.addWorksheet("Lançamentos Detalhados", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  wsDet.mergeCells("A1:I1");
  wsDet.getCell("A1").value = `RELATÓRIO DE HORAS EXTRAS E OCORRÊNCIAS — AGF PORTAS (${state.competenciaAtual})`;
  wsDet.getCell("A1").font = { name: "Calibri", size: 12, bold: true, color: { argb: "FFFFFFFF" } };
  wsDet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: AGF_GREEN } };
  wsDet.getCell("A1").alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsDet.getRow(1).height = 26;

  wsDet.mergeCells("A2:I2");
  wsDet.getCell("A2").value = `Setor: ${setorNome}  |  Líder: ${liderNome}  |  Registros: ${filtrados.length}`;
  wsDet.getCell("A2").font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF334155" } };
  wsDet.getRow(2).height = 18;

  const hDet = wsDet.getRow(4);
  hDet.values = [
    "Data",
    "Setor",
    "Colaborador",
    "Situação",
    "Período / Duração",
    "Horas (h)",
    "Autorização",
    "Lanche",
    "Observação",
  ];
  hDet.height = 24;
  hDet.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_DARK } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = thinBorder();
  });

  interface ResumoPessoa {
    nome: string;
    setor: string;
    extras: number;
    atrasos: number;
    saidas: number;
    faltas: number;
    atestados: number;
  }
  const porPessoa = new Map<string, ResumoPessoa>();

  filtrados.forEach((ap, idx) => {
    const s = state.setores.find((item) => item.id === ap.setorId);
    const det = calcularHorasApontamento(ap, horasDia);
    const tipoLabel = det.modoPonto
      ? det.statusPonto === "extra"
        ? "Ponto (Hora Extra)"
        : det.statusPonto === "falta"
          ? "Ponto (Falta / Débito)"
          : "Ponto (Tolerância ±10m)"
      : LABELS_TIPO_APONTAMENTO[det.tipo];

    const key = `${ap.setorId}::${ap.funcionarioNome.trim().toLowerCase()}`;
    const atual = porPessoa.get(key) ?? {
      nome: ap.funcionarioNome,
      setor: s?.nome ?? "-",
      extras: 0,
      atrasos: 0,
      saidas: 0,
      faltas: 0,
      atestados: 0,
    };
    if (det.modoPonto) {
      if (det.horasExtras > 0) atual.extras += det.horasExtras;
      else if (det.horasAusencia > 0) atual.atrasos += det.horasAusencia;
    } else if (det.tipo === "hora_extra") atual.extras += det.horasExtras;
    else if (det.tipo === "atraso") atual.atrasos += det.horasAusencia;
    else if (det.tipo === "saida_expediente") atual.saidas += det.horasAusencia;
    else if (
      det.tipo === "falta" ||
      det.tipo === "ausencia_nao_justificada" ||
      det.tipo === "suspensao"
    )
      atual.faltas += det.horasAusencia;
    else if (det.isAtestado) atual.atestados += det.horasAusencia;
    porPessoa.set(key, atual);

    const periodoTexto = det.modoPonto
      ? ap.temIntervalo && ap.horaSaidaIntervalo && ap.horaRetornoIntervalo
        ? `${ap.horaInicio} - ${ap.horaSaidaIntervalo}; ${ap.horaRetornoIntervalo} - ${ap.horaTermino} (${formatMinutosDuracao(det.minutosTrabalhados)} trab.)`
        : `${ap.horaInicio} - ${ap.horaTermino} (${formatMinutosDuracao(det.minutosTrabalhados)} trab.)`
      : det.tipo === "atestado_dias" || ap.modoLancamento === "dias"
        ? `${ap.quantidadeDias ?? 1} dia(s) x ${ap.horasPorDia ?? horasDia}h`
        : ap.modoLancamento === "horas"
          ? `${det.horasEfetivas.toFixed(1).replace(".", ",")}h diretas`
          : `${ap.horaInicio} - ${ap.horaTermino}`;

    const valorImpacto =
      det.modoPonto && det.statusPonto === "falta"
        ? -det.horasAusencia
        : det.horasEfetivas;

    const row = wsDet.addRow([
      ap.data.split("-").reverse().join("/"),
      s?.nome ?? "-",
      ap.funcionarioNome,
      tipoLabel,
      periodoTexto,
      valorImpacto,
      ap.autorizacaoLider,
      resolverTipoApontamento(ap) === "hora_extra"
        ? ap.lanche
          ? "Sim"
          : "Não"
        : "-",
      ap.observacao ?? "",
    ]);
    row.height = 20;
    row.eachCell((cell, colNum) => {
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
      if (idx % 2 === 1) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      }
      cell.border = thinBorder();
      cell.alignment = {
        vertical: "middle",
        horizontal:
          colNum === 1 || colNum === 5 || colNum === 8
            ? "center"
            : colNum === 6
              ? "right"
              : "left",
      };
    });
    row.getCell(6).numFmt = "#,##0.0";
  });

  wsDet.columns = [
    { width: 13 },
    { width: 30 },
    { width: 22 },
    { width: 20 },
    { width: 18 },
    { width: 12 },
    { width: 16 },
    { width: 10 },
    { width: 28 },
  ];

  // ABA 2: RESUMO POR COLABORADOR
  const wsRes = wb.addWorksheet("Resumo por Colaborador", {
    views: [{ state: "frozen", ySplit: 3 }],
  });

  wsRes.mergeCells("A1:G1");
  wsRes.getCell("A1").value = `RESUMO DE HORAS POR COLABORADOR — ${state.competenciaAtual} (${setorNome})`;
  wsRes.getCell("A1").font = { name: "Calibri", size: 12, bold: true, color: { argb: "FFFFFFFF" } };
  wsRes.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: AGF_GREEN } };
  wsRes.getCell("A1").alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsRes.getRow(1).height = 24;

  const hRes = wsRes.getRow(3);
  hRes.values = [
    "Setor",
    "Colaborador",
    "Horas Extras (h)",
    "Atrasos (h)",
    "Saídas (h)",
    "Faltas (h)",
    "Atestados (h)",
  ];
  hRes.height = 24;
  hRes.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_DARK } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = thinBorder();
  });

  Array.from(porPessoa.values())
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    .forEach((p, idx) => {
      const row = wsRes.addRow([
        p.setor,
        p.nome,
        Number(p.extras.toFixed(2)),
        Number(p.atrasos.toFixed(2)),
        Number(p.saidas.toFixed(2)),
        Number(p.faltas.toFixed(2)),
        Number(p.atestados.toFixed(2)),
      ]);
      row.height = 20;
      row.eachCell((cell, colNum) => {
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
        if (idx % 2 === 1) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
        }
        cell.border = thinBorder();
        cell.alignment = {
          vertical: "middle",
          horizontal: colNum <= 2 ? "left" : "right",
        };
        if (colNum >= 3) cell.numFmt = "#,##0.0";
      });
    });

  wsRes.columns = [
    { width: 32 },
    { width: 24 },
    { width: 16 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
  ];

  const buffer = await wb.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}

export async function exportarRelatorioHorasXlsx(params: {
  state: PPRDatabaseState;
  filtrados: ApontamentoFormularioHoras[];
  setorNome: string;
  liderNome: string;
  slugSetor: string;
}): Promise<void> {
  const buffer = await gerarWorkbookRelatorioHoras(params);
  triggerXlsxDownload(
    buffer,
    `relatorio-horas-${params.slugSetor}-${params.state.competenciaAtual}.xlsx`
  );
}
