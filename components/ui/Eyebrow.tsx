"use client";

import DecryptedText from "@/components/bits/DecryptedText";

/**
 * A section's label ("01 / PORTFOLIO"), decoding from scrambled glyphs, left
 * to right, as it scrolls into view: React Bits' Decrypted Text.
 *
 * Screen readers and crawlers get the real text from its sr-only copy; the
 * scrambled glyphs are aria-hidden. Monospace, so nothing shifts while the
 * letters change.
 */
export default function Eyebrow({ children }: { children: string }) {
  return (
    <span className="mb-4 block font-mono text-sm text-emerald-400">
      <DecryptedText
        text={children}
        animateOn="view"
        sequential
        revealDirection="start"
        speed={40}
        characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#_"
        encryptedClassName="text-emerald-600/70"
      />
    </span>
  );
}
