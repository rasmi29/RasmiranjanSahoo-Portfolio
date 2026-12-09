"use client";

import Image from "next/image";
import ProfileCard from "@/components/bits/ProfileCard";
import { PORTRAIT } from "@/lib/site";

/**
 * React Bits ProfileCard beside the hero name, wide screens only (xl, 1280px
 * and up): below that the centred paragraph leaves no room at the side, and
 * phones already meet the same card in About.
 *
 * The photo is not `priority`: under xl the card is display:none, so a lazy
 * image never downloads there, and on xl it is on screen and loads at once.
 */
export default function HeroProfileCard() {
  return (
    <ProfileCard
      name="Rasmiranjan Sahoo"
      title="Full-stack & React Native"
      // The card is ~230px wide: one line each, smaller than the About card's.
      infoClassName="bottom-4! left-4! right-4! [&>p:first-child]:text-[clamp(13px,1.1vw,16px)] [&>p:last-child]:text-[clamp(11px,0.85vw,12px)]"
      radius={20}
      holo={0.45}
      glare={0.5}
      tiltStrength={12}
      parallax={10}
      className="group w-full"
    >
      <Image
        src={PORTRAIT.portrait.src}
        alt={PORTRAIT.alt}
        fill
        sizes="(min-width: 1280px) 260px, 1px"
        className="object-cover object-[50%_25%]"
      />
    </ProfileCard>
  );
}
