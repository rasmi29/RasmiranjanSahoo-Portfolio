"use client";

import { RecapProvider } from "@/components/recap/RecapContext";
import RecapHero from "@/components/recap/RecapHero";
import ProjectRail from "@/components/recap/ProjectRail";
import BigNumbers from "@/components/recap/BigNumbers";
import YearCalendar from "@/components/recap/YearCalendar";
import MonthRiver from "@/components/recap/MonthRiver";
import ProductGrid from "@/components/recap/ProductGrid";
import StackSplit from "@/components/recap/StackSplit";
import CodeClock from "@/components/recap/CodeClock";
import ExtraHours from "@/components/recap/ExtraHours";
import PeakMonth from "@/components/recap/PeakMonth";
import TopTen from "@/components/recap/TopTen";
import QuarterClimb, { RecapOutro } from "@/components/recap/QuarterClimb";

/** The whole recap, in reading order, sharing one focus and one tooltip. */
export default function RecapStory() {
  return (
    <RecapProvider>
      <RecapHero />
      <ProjectRail />
      <BigNumbers />
      <YearCalendar />
      <MonthRiver />
      <ProductGrid />
      <StackSplit />
      <CodeClock />
      <ExtraHours />
      <PeakMonth />
      <TopTen />
      <QuarterClimb />
      <RecapOutro />
    </RecapProvider>
  );
}
