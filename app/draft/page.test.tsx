import { describe, expect, it, vi } from "vitest";

import { DraftPageClient } from "./DraftPageClient";
import DraftPage, { metadata } from "./page";
import { getAvailableStocksByYearAndSector } from "@/lib/available-stocks";

vi.mock("@/lib/available-stocks", () => ({
  getAvailableStocks: vi.fn(() => []),
  getAvailableStocksByYearAndSector: vi.fn(() => ({})),
}));

describe("Draft page", () => {
  it("renders DraftPageClient with isInformed=false", () => {
    const element = DraftPage();

    expect(element.type).toBe(DraftPageClient);
    expect(element.props.isInformed).toBe(false);
  });

  it("passes the shared stock helper result to the client", () => {
    vi.mocked(getAvailableStocksByYearAndSector).mockClear();
    const element = DraftPage();

    expect(getAvailableStocksByYearAndSector).toHaveBeenCalledOnce();
    expect(element.props.availableStocksByYearAndSector).toBe(
      vi.mocked(getAvailableStocksByYearAndSector).mock.results[0].value,
    );
  });

  it("sets the page title", () => {
    expect(metadata.title).toBe("Draft");
  });
});
