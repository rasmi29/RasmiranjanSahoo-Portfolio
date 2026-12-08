/**
 * Live sites to judge the interface by: the "UI showcase" on the homepage.
 *
 * Screenshots are the top of each live page at 1280×800, saved at 1600×1000
 * in public/Projects/showcase/. A site can also be a project in
 * lib/projects.ts (projectSlug), in which case its tile links to that page.
 */

export interface ShowcaseSite {
  id: string;
  name: string;
  /** What the site is, in a few words. */
  what: string;
  /** Who it was built for: shown as the tile's label. */
  label: "Personal UI build" | "Built at Gravitones" | "My studio";
  url: string;
  image: { src: string; alt: string };
  /** The site's own colour, for the tile's hover light. */
  accent: string;
  projectSlug?: string;
}

const IMG = "/Projects/showcase";

export const showcase: ShowcaseSite[] = [
  {
    id: "wayline",
    name: "Wayline",
    what: "Bus-booking brand site with a live seat-lock demo",
    label: "Personal UI build",
    url: "https://bus-booking-murex.vercel.app",
    image: {
      src: `${IMG}/wayline.webp`,
      alt: "Wayline hero at night: 'Every seat, accounted for.' beside an illustrated coach driving through a city towards a destination pin",
    },
    accent: "#5b7cff",
    projectSlug: "wayline-landing",
  },
  {
    id: "quickbite",
    name: "QuickBite",
    what: "Food-reels landing page with 16 animated sections",
    label: "Personal UI build",
    url: "https://quickbyte-xi.vercel.app",
    image: {
      src: `${IMG}/quickbite.webp`,
      alt: "QuickBite hero: 'See it. Save it. Go eat it.' beside a phone playing a food reel, surrounded by momos, dosa and chai",
    },
    accent: "#f97316",
    projectSlug: "quickbite-landing",
  },
  {
    id: "zyrilo",
    name: "Zyrilo",
    what: "Illustrated site for a creator-led food app",
    label: "Built at Gravitones",
    url: "https://zyrilo.app",
    image: {
      src: `${IMG}/zyrilo.webp`,
      alt: "Zyrilo hero: 'Find your next favourite bite.' with an illustrated girl and cat reading beside a phone showing food places",
    },
    accent: "#f05a28",
    projectSlug: "zyrilo",
  },
  {
    id: "deveekitchen",
    name: "Devee Kitchen",
    what: "Restaurant site that sells its ordering app",
    label: "Built at Gravitones",
    url: "https://deveekitchen.com",
    image: {
      src: `${IMG}/deveekitchen.webp`,
      alt: "Devee Kitchen hero: 'Bhubaneswar's kitchen, now in your pocket.' beside the ordering app showing biryani, thali and tikka",
    },
    accent: "#ef4444",
    projectSlug: "restaurant-delivery",
  },
  {
    id: "vedrastores",
    name: "Vedra Stores",
    what: "Bulk-buying shop front for a Kenyan marketplace",
    label: "Built at Gravitones",
    url: "https://shop.vedrastores.co.ke",
    image: {
      src: `${IMG}/vedrastores.webp`,
      alt: "Vedra Stores shop hero: 'Bulk buying power, finally for everyone.' with 300+ product lines, 10–50% savings and 2-hour delivery",
    },
    accent: "#60a5fa",
    projectSlug: "vedrastores",
  },
  {
    id: "rathaworks",
    name: "Rathaworks",
    what: "My studio's site, with a 3D hero",
    label: "My studio",
    url: "https://work.rasmiranjan.in",
    image: {
      src: `${IMG}/rathaworks.webp`,
      alt: "Rathaworks hero: 'Websites, apps & software that grow your business.' beside a 3D globe orbited by dashboard screens",
    },
    accent: "#c8f53b",
  },
];

export const hostOf = (url: string) => new URL(url).host;
