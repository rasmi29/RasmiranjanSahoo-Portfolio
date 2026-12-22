"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/**
 * Shared state for the recap page: which product is in focus (every chart
 * dims the others), and one tooltip for every chart.
 *
 * The tooltip is written straight into the DOM with textContent, so hovering
 * across a calendar of 355 cells never re-renders React.
 */

export interface TipRow {
  color?: string;
  value: string;
  label: string;
}

interface RecapState {
  focus: number | null;
  setFocus: (p: number | null) => void;
  /** Dimmed unless no product is in focus or `p` is the one. */
  dim: (p: number) => boolean;
  showTip: (e: { clientX: number; clientY: number }, title: string, rows: TipRow[]) => void;
  hideTip: () => void;
}

const Ctx = createContext<RecapState | null>(null);

export function useRecap() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useRecap outside RecapProvider");
  return v;
}

export function RecapProvider({ children }: { children: ReactNode }) {
  const [focus, setFocusState] = useState<number | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const setFocus = useCallback((p: number | null) => setFocusState((cur) => (cur === p ? null : p)), []);

  const hideTip = useCallback(() => {
    if (tipRef.current) tipRef.current.style.display = "none";
  }, []);

  const showTip = useCallback((e: { clientX: number; clientY: number }, title: string, rows: TipRow[]) => {
    const tip = tipRef.current;
    if (!tip) return;
    tip.replaceChildren();
    const t = document.createElement("div");
    t.className = "recap-tip-title";
    t.textContent = title;
    tip.append(t);
    for (const r of rows) {
      const row = document.createElement("div");
      row.className = "recap-tip-row";
      const key = document.createElement("i");
      key.style.background = r.color ?? "transparent";
      const b = document.createElement("b");
      b.textContent = r.value;
      const s = document.createElement("span");
      s.textContent = r.label;
      row.append(key, b, s);
      tip.append(row);
    }
    tip.style.display = "block";
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    tip.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX + 14))}px`;
    tip.style.top = `${Math.max(8, Math.min(window.innerHeight - h - 8, e.clientY - h - 12))}px`;
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", hideTip, { passive: true });
    return () => window.removeEventListener("scroll", hideTip);
  }, [hideTip]);

  const value = useMemo<RecapState>(
    () => ({ focus, setFocus, dim: (p) => focus !== null && focus !== p, showTip, hideTip }),
    [focus, setFocus, showTip, hideTip],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div ref={tipRef} className="recap-tip" role="status" aria-live="polite" />
    </Ctx.Provider>
  );
}

/**
 * Pointer and keyboard handlers for one chart mark: hover or focus shows the
 * tooltip, so every value is reachable without a mouse.
 */
export function useTip() {
  const { showTip, hideTip } = useRecap();
  return useCallback(
    (title: string, rows: () => TipRow[]) => ({
      tabIndex: 0,
      onPointerMove: (e: React.PointerEvent) => showTip(e, title, rows()),
      onPointerLeave: hideTip,
      onFocus: (e: React.FocusEvent) => {
        const r = (e.currentTarget as Element).getBoundingClientRect();
        showTip({ clientX: r.left + r.width / 2, clientY: r.top }, title, rows());
      },
      onBlur: hideTip,
    }),
    [showTip, hideTip],
  );
}
