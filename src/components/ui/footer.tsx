import React from "react";

export function AppFooter() {
  return (
    <footer className="print:hidden border-t border-white/75 bg-white/45 backdrop-blur-md py-5 text-center text-xs text-[#52658B] mt-8">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
          <span className="font-bold text-[#081940]">Gestão PPR AGF</span>
          <span className="hidden sm:inline text-[#0B1B3F]/20">/</span>
          <span>Apuração Executiva por Portas Líquidas e Indicadores Progressivos</span>
        </div>
        <div className="flex items-center gap-4 text-[#4B5D82] font-semibold">
          <a
            href="/Manual_Passo_a_Passo_PPR_AGF.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#2563EB] transition-colors"
          >
            Manual Passo a Passo PDF
          </a>
        </div>
      </div>
    </footer>
  );
}
