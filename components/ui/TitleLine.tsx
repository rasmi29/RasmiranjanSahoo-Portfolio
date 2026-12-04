import type { CSSProperties, ReactNode } from "react";

/** The `--d` delay that the CSS entrances (.hero-in, .title-line, .rise-in) read. */
export const enterDelay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/**
 * One line of a page title, rising out of a mask as the page loads. It is
 * CSS (.title-mask / .title-line in globals.css), so it works in server
 * components, paints before React does and needs no JavaScript.
 *
 * Lines are blocks, so put a {" "} between them to keep the heading's text
 * (what crawlers and screen readers get) from running two words together.
 */
export default function TitleLine({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  /** In ms, from when the page paints. */
  delay?: number;
  className?: string;
}) {
  return (
    <span className="title-mask">
      <span className={className ? `title-line ${className}` : "title-line"} style={enterDelay(delay)}>
        {children}
      </span>
    </span>
  );
}
