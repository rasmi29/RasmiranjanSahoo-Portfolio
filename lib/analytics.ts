/**
 * Cookieless analytics with Umami Cloud (https://cloud.umami.is). It sets no
 * cookies, so no consent banner is needed.
 *
 * The website ID is public (it ships in every page), so it lives here rather
 * than in a secret. Empty means analytics is off: no script, no events.
 *
 * Only visits on the live domain are counted (`domains`), so local dev and
 * preview builds stay out of the numbers.
 */
import { SITE_URL } from "@/lib/site";

/** From Umami → Websites → Portfolio (rasmiranjan.in) → Tracking code. */
const UMAMI_WEBSITE_ID = "b2ae25ef-f260-4899-b2f4-87f1de0099ec";

export const UMAMI = {
  websiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID || UMAMI_WEBSITE_ID,
  src: "https://cloud.umami.is/script.js",
  domains: new URL(SITE_URL).host,
} as const;

type Props = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Props) => void };
  }
}

/**
 * Sends a custom event. Events used on this site:
 * - resume_open: the résumé viewer opened (props: page)
 * - resume_download: the PDF was downloaded (props: label, page)
 * - hire_click: a Hire me / Get in touch button (props: label, page)
 * - contact_link: email, LinkedIn, GitHub… in the contact section (props: label, page)
 * - contact_submitted: the contact form was sent (props: reason)
 * - command_menu: something was chosen in the Ctrl+K quick menu (props: action)
 */
export function track(event: string, props?: Props) {
  if (typeof window === "undefined") return;
  try {
    window.umami?.track(event, props);
  } catch {
    // Analytics must never break the page.
  }
}
