"use client";

import { useRef, type ComponentPropsWithoutRef, type ElementType } from "react";
import { useReveal, type RevealOptions } from "@/lib/useReveal";

type RevealProps = RevealOptions &
  ComponentPropsWithoutRef<"div"> & {
    as?: ElementType;
    href?: string;
    target?: string;
    rel?: string;
  };

/**
 * An element that fades up into place as it scrolls in, or whose children do
 * (`items`). See useReveal for how it keeps the server HTML visible.
 */
export default function Reveal({ as: Tag = "div", items, stagger, y, scale, ease, duration, delay, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, { items, stagger, y, scale, ease, duration, delay });
  return <Tag ref={ref} {...rest} />;
}
