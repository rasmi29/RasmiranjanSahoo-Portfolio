/**
 * The Ctrl+K / ⌘K quick menu (components/command/CommandMenu.tsx) listens for
 * this event, so a button anywhere can open it without a context provider.
 */
export const COMMAND_MENU_EVENT = "command-menu:open";

export function openCommandMenu() {
  window.dispatchEvent(new Event(COMMAND_MENU_EVENT));
}

/** Starts loading the menu's code, e.g. when a pointer heads for its button. */
export function preloadCommandMenu() {
  void import("@/components/command/CommandPalette");
}
