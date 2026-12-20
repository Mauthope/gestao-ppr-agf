"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { InfoTooltip } from "./info-tooltip";

export type SquircleColor = "blue" | "emerald" | "amber" | "violet";

interface SquircleKpiCardProps {
  badgeNumber: number;
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  tooltip?: string;
  icon: LucideIcon;
  color?: SquircleColor;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

const ACCENT_THEMES: Record<
  SquircleColor,
  { iconGrad: string; glow: string; badgeClass: string }
> = {
  blue: {
    iconGrad: "linear-gradient(135deg, #0F2B7B 0%, #2563EB 55%, #00D2FF 100%)",
    glow: "rgba(0, 210, 255, 0.22)",
    badgeClass: "bg-[#0F2B7B] text-white border-white",
  },
  emerald: {
    iconGrad: "linear-gradient(135deg, #0F766E 0%, #0D9488 55%, #2DD4BF 100%)",
    glow: "rgba(45, 212, 191, 0.24)",
    badgeClass: "bg-[#0F766E] text-white border-white",
  },
  amber: {
    iconGrad: "linear-gradient(135deg, #B45309 0%, #D97706 55%, #F59E0B 100%)",
    glow: "rgba(245, 158, 11, 0.2)",
    badgeClass: "bg-[#B45309] text-white border-white",
  },
  violet: {
    iconGrad: "linear-gradient(135deg, #0A2463 0%, #3730A3 55%, #818CF8 100%)",
    glow: "rgba(99, 102, 241, 0.22)",
    badgeClass: "bg-[#3730A3] text-white border-white",
  },
};

export function SquircleKpiCard({
  badgeNumber,
  title,
  value,
  unit,
  subtitle,
  tooltip,
  icon: Icon,
  color = "blue",
  active = false,
  onClick,
  className,
}: SquircleKpiCardProps) {
  const theme = ACCENT_THEMES[color];

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        "glass-panel glass-panel-hover relative overflow-hidden h-full p-4 sm:p-5 flex flex-col justify-between group min-w-0",
        onClick && "cursor-pointer",
        active &&
          "ring-2 ring-[#2563EB]/55 border-white shadow-[0_26px_64px_-14px_rgba(37,99,235,0.22),inset_0_1px_1px_rgba(255,255,255,1)]",
        className
      )}
    >
      {/* Auroras suaves de vidro fosco (padrao MetricCard orcamento-industrial) */}
      <div
        aria-hidden="true"
        style={{ background: theme.glow }}
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-[48px]"
      />
      <div
        aria-hidden="true"
        style={{ background: theme.glow }}
        className="pointer-events-none absolute -bottom-12 left-8 h-28 w-44 rounded-full opacity-55 blur-[56px]"
      />

      <div className="relative z-10 flex items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-heading font-extrabold border shrink-0 shadow-xs",
              theme.badgeClass
            )}
          >
            {badgeNumber}
          </span>
          <span className="uppercase font-extrabold text-[10.5px] leading-tight tracking-[0.06em] text-[#4B5D82]">
            {title}
          </span>
          {tooltip && <InfoTooltip text={tooltip} title={title} />}
        </div>

        <div
          style={{ background: theme.iconGrad }}
          className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-[0_10px_22px_-6px_rgba(15,43,123,0.45)] ring-2 ring-white/80"
        >
          <Icon className="w-4 h-4 stroke-[2.3]" />
        </div>
      </div>

      <div className="relative z-10 min-w-0">
        <div className="flex items-baseline gap-1.5 mb-1">
          <span className="font-heading font-extrabold text-xl sm:text-2xl text-[#081940] tracking-tight tabular-nums lining-nums truncate">
            {value}
          </span>
          {unit && (
            <span className="text-xs font-bold text-[#52658B] shrink-0">
              {unit}
            </span>
          )}
        </div>

        {subtitle && (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs font-semibold text-[#52658B] leading-snug line-clamp-2">
              {subtitle}
            </span>
            {onClick && (
              <ChevronRight className="w-4 h-4 text-[#4B5D82]/60 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all shrink-0" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
