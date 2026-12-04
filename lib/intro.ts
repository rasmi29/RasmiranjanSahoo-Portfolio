/**
 * Runs `callback` once the homepage's first-visit intro has finished.
 *
 * app/page.tsx sets <html data-intro="play"> while the loader covers the page
 * (see the "Intro → hero choreography" notes in globals.css). Anything that
 * should start "when the visitor can see the hero" waits for it to change;
 * on repeat visits and every other page it runs straight away.
 *
 * Returns a function that cancels the wait.
 */
export function onIntroDone(callback: () => void): () => void {
  const root = document.documentElement;
  if (root.dataset.intro !== "play") {
    callback();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (root.dataset.intro === "play") return;
    observer.disconnect();
    callback();
  });
  observer.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
  return () => observer.disconnect();
}
