"use client";

import { useEffect } from "react";
import { playExecutiveClick } from "@/lib/tactileSound";

const SELECTOR = '.glossy-pill:not([data-no-tactile="true"]), .btn3d-optical';

function isDisabled(el: HTMLElement): boolean {
  if (el.getAttribute("aria-disabled") === "true") return true;
  if ("disabled" in el && Boolean((el as HTMLButtonElement).disabled)) return true;
  return false;
}

function getInteractiveTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const match = node.closest(SELECTOR);
  if (!(match instanceof HTMLElement)) return null;
  if (isDisabled(match)) return null;
  return match;
}

function applyPointerLightAndTilt(
  el: HTMLElement,
  clientX: number,
  clientY: number,
  amplify: boolean
): void {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width - 0.5) * 2));
  const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height - 0.5) * 2));
  el.style.setProperty("--mx", `${((nx + 1) * 50).toFixed(1)}%`);
  el.style.setProperty("--my", `${((ny + 1) * 50).toFixed(1)}%`);
  const mult = amplify ? 1.5 : 1;
  el.style.setProperty("--rx", `${(-ny * 3.2 * mult).toFixed(2)}deg`);
  el.style.setProperty("--ry", `${(nx * 3.2 * mult).toFixed(2)}deg`);
}

function resetTilt(el: HTMLElement): void {
  el.style.setProperty("--rx", "0deg");
  el.style.setProperty("--ry", "0deg");
}

export function TactileClickListener() {
  useEffect(() => {
    let activeBtn: HTMLElement | null = null;
    let activeBezel: HTMLElement | null = null;
    let hoveredBtn: HTMLElement | null = null;

    const releaseActive = (cancelled: boolean) => {
      if (!activeBtn) return;
      const btn = activeBtn;
      const bezel = activeBezel;
      activeBtn = null;
      activeBezel = null;
      btn.classList.remove("is-pressed");
      bezel?.classList.remove("is-pressed");
      resetTilt(btn);
      if (!cancelled) {
        playExecutiveClick("up");
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const target = getInteractiveTarget(e.target);
      if (hoveredBtn && hoveredBtn !== target && hoveredBtn !== activeBtn) {
        resetTilt(hoveredBtn);
      }
      hoveredBtn = target;
      if (target) {
        applyPointerLightAndTilt(target, e.clientX, e.clientY, target === activeBtn);
      } else if (activeBtn) {
        applyPointerLightAndTilt(activeBtn, e.clientX, e.clientY, true);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const target = getInteractiveTarget(e.target);
      if (!target) return;
      if (activeBtn) releaseActive(true);
      activeBtn = target;
      const bezel = target.closest(".btn3d-cnc-bezel");
      activeBezel = bezel instanceof HTMLElement ? bezel : null;
      applyPointerLightAndTilt(target, e.clientX, e.clientY, true);
      target.classList.add("is-pressed");
      activeBezel?.classList.add("is-pressed");
      playExecutiveClick("down");
    };

    const handlePointerUp = () => {
      releaseActive(false);
    };

    const handlePointerCancel = () => {
      releaseActive(true);
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (!hoveredBtn) return;
      const rel = e.relatedTarget;
      if (rel instanceof Node && hoveredBtn.contains(rel)) return;
      if (hoveredBtn !== activeBtn) {
        resetTilt(hoveredBtn);
      }
      hoveredBtn = null;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || e.repeat) return;
      const target = getInteractiveTarget(e.target);
      if (!target) return;
      activeBtn = target;
      const bezel = target.closest(".btn3d-cnc-bezel");
      activeBezel = bezel instanceof HTMLElement ? bezel : null;
      target.classList.add("is-pressed");
      activeBezel?.classList.add("is-pressed");
      playExecutiveClick("down");
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      releaseActive(false);
    };

    const handleBlur = () => {
      releaseActive(true);
      if (hoveredBtn) {
        resetTilt(hoveredBtn);
        hoveredBtn = null;
      }
    };

    document.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("pointercancel", handlePointerCancel, { passive: true });
    document.addEventListener("pointerout", handlePointerOut, { passive: true });
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      releaseActive(true);
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointercancel", handlePointerCancel);
      document.removeEventListener("pointerout", handlePointerOut);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  return null;
}
