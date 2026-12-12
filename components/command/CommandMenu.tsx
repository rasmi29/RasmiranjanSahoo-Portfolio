"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { COMMAND_MENU_EVENT, preloadCommandMenu } from "@/lib/commandMenu";

const CommandPalette = dynamic(() => import("@/components/command/CommandPalette"), { ssr: false });

/**
 * The quick menu's switch: Ctrl+K (⌘K on a Mac) or the header's search
 * button opens it, the same keys or Escape close it. The menu itself
 * (CommandPalette) is only downloaded when it's about to be used: pressing
 * Ctrl or ⌘ on its own, or pointing at the button, starts the download.
 */
export default function CommandMenu() {
  const [open, setOpen] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Control" || e.key === "Meta") {
        preloadCommandMenu();
        return;
      }
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.repeat) return;
      e.preventDefault();
      setOpen((wasOpen) => {
        if (!wasOpen) returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        return !wasOpen;
      });
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(COMMAND_MENU_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(COMMAND_MENU_EVENT, show);
    };
  }, []);

  if (!open) return null;
  return (
    <CommandPalette
      onClose={(restoreFocus = true) => {
        setOpen(false);
        if (restoreFocus) returnFocus.current?.focus({ preventScroll: true });
      }}
    />
  );
}
