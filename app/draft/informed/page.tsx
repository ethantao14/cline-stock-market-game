import type { Metadata } from "next";

import { DraftPageClient } from "../DraftPageClient";

import { getAvailableStocksByYearAndSector } from "@/lib/available-stocks";

export const metadata: Metadata = {
  title: "Informed Draft",
};

export default function InformedDraftPage() {
  const availableStocksByYearAndSector = getAvailableStocksByYearAndSector();

  return <DraftPageClient isInformed={true} availableStocksByYearAndSector={availableStocksByYearAndSector} />;
}