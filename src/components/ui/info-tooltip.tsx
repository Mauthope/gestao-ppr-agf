"use client";

import React, { useEffect, useRef, useState } from "react";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface InfoTooltipProps {
  title?: string;
  text: string;
  align?: "left" | "center" | "right";
  className?: string;
}

export function InfoTooltip({
  title,
  text,
  align = "center",
  className,
}: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const alignClasses =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-flex items-center shrink-0", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={title ? `Explicação: ${title}` : "Explicação deste valor"}
        aria-expanded={open}
        className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#4B5D82] hover:text-[#2563EB] hover:bg-blue-600/10 transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          className={cn(
            "glass-navy absolute bottom-full mb-2 z-50 w-64 sm:w-72 p-3 rounded-2xl text-white border border-sky-300/35 shadow-2xl text-[11px] leading-relaxed pointer-events-auto",
            alignClasses
          )}
        >
          {title && (
            <div className="font-heading font-bold text-sky-300 mb-1 text-xs">
              {title}
            </div>
          )}
          <div className="text-slate-100 font-normal whitespace-normal">
            {text}
          </div>
        </div>
      )}
    </div>
  );
}
