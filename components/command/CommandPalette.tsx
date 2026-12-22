"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { projects, projectHref } from "@/lib/projects";
import { articles } from "@/lib/writing";
import { AUTHOR, NAV_ITEMS, PROFILES, RESUME } from "@/lib/site";
import { track } from "@/lib/analytics";
import { lockScroll, scrollToTarget, unlockScroll } from "@/lib/smoothScroll";
import { useMotionSwitch } from "@/lib/motionPreference";
import { openResume } from "@/components/resume/resumeEvents";
import { markClientNav } from "@/components/PageTransitions";

type Group = "Pages" | "Projects" | "Actions" | "Writing" | "Profiles";
const GROUPS: Group[] = ["Pages", "Actions", "Projects", "Writing", "Profiles"];

type Command = {
  id: string;
  group: Group;
  label: string;
  /** Short grey text on the right. */
  detail?: string;
  /** Extra words to match, never shown. */
  keywords?: string;
  /** An in-site page. */
  href?: string;
  /** Another site, opened in a new tab. */
  external?: string;
  /**
   * Anything else. The menu then closes, leaving focus to whatever the action
   * opens; return "stay" to keep it open, or "return-focus" to close it and
   * put focus back where it was.
   */
  run?: () => void | "stay" | "return-focus";
  disabled?: boolean;
};

const PAGES: Command[] = [
  ...NAV_ITEMS.map((item) => ({ id: `page-${item.section}`, group: "Pages" as const, label: item.name, href: item.href })),
  { id: "page-projects", group: "Pages", label: "All projects", detail: "Every site and app", href: "/projects" },
  { id: "page-recap", group: "Pages", label: "2026 Recap", detail: "My year in commits", href: "/recap" },
  { id: "page-resume", group: "Pages", label: "Résumé", keywords: "resume cv", href: RESUME.page },
];

const PROJECTS: Command[] = projects.map((p) => ({
  id: `project-${p.slug}`,
  group: "Projects",
  label: p.title,
  detail: `${p.type} · ${p.year}`,
  keywords: [p.client, p.tagline, ...p.tech, ...p.keywords].filter(Boolean).join(" "),
  href: projectHref(p),
}));

const WRITING: Command[] = articles.map((a) => ({
  id: `article-${a.url.split("/").pop()}`,
  group: "Writing",
  label: a.title,
  detail: a.category,
  keywords: [a.project, a.excerpt].filter(Boolean).join(" "),
  external: a.url,
}));

const PROFILE_LINKS: Command[] = PROFILES.map((p) => ({
  id: `profile-${p.name.toLowerCase()}`,
  group: "Profiles",
  label: p.name,
  detail: new URL(p.url).hostname.replace(/^www\./, ""),
  external: p.url,
}));

/** Every word of the query must appear somewhere; title matches rank first. */
function search(commands: Command[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return commands;
  return commands
    .map((c) => {
      const label = c.label.toLowerCase();
      const haystack = `${label} ${c.detail ?? ""} ${c.keywords ?? ""} ${c.group}`.toLowerCase();
      if (!words.every((w) => haystack.includes(w))) return null;
      const rank = label.startsWith(words[0]) ? 0 : words.every((w) => label.includes(w)) ? 1 : 2;
      return { c, rank };
    })
    .filter((x): x is { c: Command; rank: number } => x !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.c);
}

/**
 * The quick menu: jump to any page or project, copy the email address, open
 * or download the résumé, switch motion off, or head to a profile or an
 * article. Opened with Ctrl+K / ⌘K or the header's search button
 * (components/command/CommandMenu.tsx, which loads this on demand).
 *
 * It follows the combobox pattern: focus stays in the search field, the
 * arrow keys move through the results (announced via aria-activedescendant),
 * Enter runs one, Escape closes, and focus returns to where it was.
 */
export default function CommandPalette({ onClose }: { onClose: (restoreFocus?: boolean) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const motion = useMotionSwitch();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  useEffect(() => {
    lockScroll();
    inputRef.current?.focus();
    return () => unlockScroll();
  }, []);

  const actions = useMemo<Command[]>(
    () => [
      {
        id: "copy-email",
        group: "Actions",
        label: copied ? "Copied to the clipboard" : "Copy email address",
        detail: AUTHOR.email,
        keywords: "mail contact",
        run: () => {
          const copy = navigator.clipboard?.writeText(AUTHOR.email) ?? Promise.reject();
          copy.then(
            () => {
              setCopied(true);
              setTimeout(() => onClose(), 900);
            },
            // No clipboard (an insecure page, or permission refused): open a new email instead.
            () => {
              window.location.href = `mailto:${AUTHOR.email}`;
              onClose();
            },
          );
          return "stay";
        },
      },
      {
        id: "open-resume",
        group: "Actions",
        label: "Open résumé",
        keywords: "resume cv view",
        run: () => {
          // After the menu has released its scroll lock, so the two never overlap.
          requestAnimationFrame(() => requestAnimationFrame(() => openResume()));
        },
      },
      {
        id: "download-resume",
        group: "Actions",
        label: "Download résumé",
        detail: `PDF · ${RESUME.pdfKB} KB`,
        keywords: "resume cv pdf",
        run: () => {
          const a = document.createElement("a");
          a.href = RESUME.pdf;
          a.download = RESUME.fileName;
          a.click();
          track("resume_download", { label: "Quick menu", page: window.location.pathname });
          return "return-focus";
        },
      },
      {
        id: "reduce-motion",
        group: "Actions",
        label: `Reduce motion: ${motion.on ? "on" : "off"}`,
        detail: motion.locked ? "Set by your device" : motion.on ? "Turn off" : "Turn on",
        keywords: "animation accessibility still calm",
        disabled: motion.locked,
        run: () => {
          motion.toggle();
          return "stay";
        },
      },
    ],
    [copied, motion, onClose],
  );

  const results = useMemo(() => {
    const found = search([...PAGES, ...actions, ...PROJECTS, ...WRITING, ...PROFILE_LINKS], query);
    // Shown in group order, best matches first within each group.
    return GROUPS.flatMap((g) => found.filter((c) => c.group === g));
  }, [actions, query]);

  const current = Math.min(active, Math.max(0, results.length - 1));
  const optionId = (i: number) => `${listId}-${i}`;

  useEffect(() => {
    listRef.current?.querySelector(`[id="${optionId(current)}"]`)?.scrollIntoView({ block: "nearest" });
    // optionId only depends on listId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, listId]);

  const run = (c: Command | undefined) => {
    if (!c || c.disabled) return;
    track("command_menu", { action: c.id });
    if (c.run) {
      const next = c.run();
      if (next !== "stay") onClose(next === "return-focus");
      return;
    }
    if (c.external) {
      window.open(c.external, "_blank", "noopener,noreferrer");
      onClose();
      return;
    }
    if (!c.href) return;
    onClose(false);
    const url = new URL(c.href, window.location.href);
    if (url.pathname === pathname) {
      // Already here: glide to the section, or to the top.
      const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
      scrollToTarget(target ?? 0);
      return;
    }
    markClientNav();
    router.push(c.href);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const last = results.length - 1;
    if (e.key === "ArrowDown") setActive(current >= last ? 0 : current + 1);
    else if (e.key === "ArrowUp") setActive(current <= 0 ? last : current - 1);
    else if (e.key === "Home" && e.ctrlKey) setActive(0);
    else if (e.key === "End" && e.ctrlKey) setActive(last);
    else if (e.key === "Enter") run(results[current]);
    else if (e.key === "Escape") onClose();
    else if (e.key === "Tab") {
      // Nothing else in here takes focus; keep it in the field.
    } else return;
    e.preventDefault();
  };

  return (
    <div
      className="command-backdrop fixed inset-0 z-[80] flex items-start justify-center bg-black/75 px-4 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick menu"
        className="command-panel w-full max-w-xl overflow-hidden border border-white/10 bg-neutral-950 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4">
          <svg aria-hidden="true" className="h-4 w-4 shrink-0 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? optionId(current) : undefined}
            aria-label="Search pages, projects and actions"
            placeholder="Search pages, projects, actions…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            spellCheck={false}
            autoComplete="off"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-neutral-500"
          />
          <kbd className="hidden shrink-0 border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 sm:block">ESC</kbd>
        </div>

        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Results"
          data-lenis-prevent=""
          className="max-h-[min(60vh,440px)] overflow-y-auto overscroll-contain p-2"
        >
          {GROUPS.map((group) => {
            const items = results.map((c, i) => ({ c, i })).filter(({ c }) => c.group === group);
            if (!items.length) return null;
            const headingId = `${listId}-${group}`;
            return (
              <li key={group} role="none">
                <div id={headingId} className="px-3 pt-3 pb-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-400/80">
                  {group}
                </div>
                <ul role="group" aria-labelledby={headingId}>
                  {items.map(({ c, i }) => (
                    <li
                      key={c.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === current}
                      aria-disabled={c.disabled || undefined}
                      onMouseMove={() => i !== current && setActive(i)}
                      onClick={() => run(c)}
                      className="flex cursor-pointer items-center justify-between gap-4 px-3 py-2.5 text-sm text-neutral-300 aria-disabled:cursor-default aria-disabled:opacity-60 aria-selected:bg-white/[0.06] aria-selected:text-white"
                    >
                      <span className="min-w-0 truncate">{c.label}</span>
                      <span className="flex shrink-0 items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                        {c.detail && <span className="max-w-[16rem] truncate normal-case tracking-normal">{c.detail}</span>}
                        {c.external && <span aria-label="opens in a new tab">↗</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
          {!results.length && (
            <li role="none" className="px-3 py-10 text-center text-sm text-neutral-500">
              Nothing matches “{query}”.
            </li>
          )}
        </ul>

        <div aria-live="polite" className="sr-only">
          {copied ? "Email address copied" : ""}
        </div>
        <div aria-hidden="true" className="flex items-center gap-5 border-t border-white/10 px-4 py-2.5 font-mono text-[10px] uppercase tracking-widest text-neutral-500">
          <span>↑↓ move</span>
          <span>↵ open</span>
          <span className="ml-auto">Ctrl K to close</span>
        </div>
      </div>
    </div>
  );
}
