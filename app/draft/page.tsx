import type { Metadata } from "next";

import { DraftPageClient } from "./DraftPageClient";

import { getAvailableStocksByYearAndSector } from "@/lib/available-stocks";

export const metadata: Metadata = {
  title: "Draft",
};

export default function DraftPage() {
  const availableStocksByYearAndSector = getAvailableStocksByYearAndSector();

  return <DraftPageClient isInformed={false} availableStocksByYearAndSector={availableStocksByYearAndSector} />;
}