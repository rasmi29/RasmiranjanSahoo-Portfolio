"use client";

import { useId } from "react";
import { useMotionSwitch } from "@/lib/motionPreference";

/**
 * The site's "Reduce motion" switch (lib/motionPreference.ts), for anyone the
 * scroll effects bother or slow down. It sits in the footer and the phone
 * menu, and the Ctrl+K menu has it too. When the device itself asks for
 * reduced motion the switch shows as on and can't be turned off here.
 */
export default function MotionToggle({ className = "" }: { className?: string }) {
  const { on, locked, toggle } = useMotionSwitch();
  const noteId = useId();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-disabled={locked || undefined}
      aria-describedby={locked ? noteId : undefined}
      onClick={locked ? undefined : toggle}
      title={locked ? "Your device is set to reduce motion" : undefined}
      className={`group inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-200 aria-disabled:cursor-not-allowed aria-disabled:hover:text-neutral-500 ${className}`}
    >
      <span>Reduce motion</span>
      <span
        aria-hidden="true"
        className={`relative h-4 w-7 shrink-0 rounded-full border transition-colors ${
          on ? "border-emerald-400/60 bg-emerald-400/20" : "border-white/20 bg-white/5"
        }`}
      >
        <span
          className={`absolute top-1/2 left-0.5 h-2.5 w-2.5 -translate-y-1/2 rounded-full transition-[translate,background-color] duration-200 ${
            on ? "translate-x-3 bg-emerald-400" : "bg-neutral-400"
          }`}
        />
      </span>
      {locked && (
        <span id={noteId} className="sr-only">
          Set by your device
        </span>
      )}
    </button>
  );
}
