"use client";

import React from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type CapsuleVariant =
  | "primary"
  | "cyan"
  | "navy"
  | "amber"
  | "violet"
  | "emerald"
  | "danger"
  | "porcelain"
  | "slate";

type OpticalColor =
  | "blue"
  | "navy"
  | "emerald"
  | "amber"
  | "violet"
  | "red"
  | "white";

interface GlassCapsuleButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: CapsuleVariant;
  isLoading?: boolean;
  isSuccess?: boolean;
  icon?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  withOuterShell?: boolean;
  showLed?: boolean;
}

const VARIANT_TO_COLOR: Record<CapsuleVariant, OpticalColor> = {
  primary: "blue",
  cyan: "blue",
  navy: "navy",
  amber: "amber",
  violet: "violet",
  emerald: "emerald",
  danger: "red",
  porcelain: "white",
  slate: "white",
};

export function GlassCapsuleButton({
  children,
  variant = "primary",
  isLoading = false,
  isSuccess = false,
  icon,
  size = "md",
  showLed,
  className,
  disabled,
  type = "button",
  ...props
}: GlassCapsuleButtonProps) {
  const effectiveVariant: CapsuleVariant = isLoading
    ? "danger"
    : isSuccess
      ? "emerald"
      : variant;

  const colorKey = VARIANT_TO_COLOR[effectiveVariant];
  const shouldShowLed = showLed ?? colorKey !== "white";

  const sizeClasses = {
    sm: "px-3.5 py-2 text-xs min-h-[36px]",
    md: "px-5 py-2.5 text-sm min-h-[42px]",
    lg: "px-7 py-3 text-base min-h-[48px]",
  };

  return (
    <span
      className={cn("btn3d-cnc-bezel shrink-0", className)}
      data-color={colorKey}
    >
      <span className="btn3d-cnc-chamfer">
        <span className="btn3d-cnc-socket">
          <span className="btn3d-socket-optic" aria-hidden="true" />
          <button
            type={type}
            disabled={disabled || isLoading}
            className="btn3d-optical"
            {...props}
          >
            <span className="btn3d-ao" aria-hidden="true" />
            <span className="btn3d-skirt" aria-hidden="true" />
            <span className={cn("btn3d-cap", sizeClasses[size])}>
              <span className="btn3d-grain" aria-hidden="true" />
              <span className="btn3d-softbox" aria-hidden="true" />
              <span className="btn3d-subsurface" aria-hidden="true" />
              <span className="btn3d-pointer-light" aria-hidden="true" />
              <span className="btn3d-well-cast" aria-hidden="true" />
              {shouldShowLed && (
                <span className="btn3d-led relative z-10" aria-hidden="true" />
              )}
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 relative z-10" />
              ) : isSuccess ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 relative z-10" />
              ) : (
                icon && <span className="shrink-0 relative z-10">{icon}</span>
              )}
              <span className="relative z-10 truncate">{children}</span>
            </span>
          </button>
        </span>
      </span>
    </span>
  );
}
