import type { Metadata } from "next";
import { MarketplaceCatalog } from "@/components/newui/MarketplaceCatalog";

export const metadata: Metadata = {
  title: "Marketplace",
  description: "Browse scientific tasks, scored tests and training examples for AI.",
  robots: { index: false, follow: false },
};

export default function MarketplacePage() {
  return (
    <div className="nu-page py-12 md:py-16">
      <p className="nu-label">Marketplace</p>
      <h1 className="mt-6 max-w-[12em] text-[40px] leading-[1.05] md:text-[64px]">Scientific tasks for AI.</h1>
      <p className="mt-6 max-w-[28em] text-[22px] italic leading-snug md:text-[28px]">
        We check each task before release. A scoring program compares the model’s answer with a known result.
      </p>
      <MarketplaceCatalog />
    </div>
  );
}
