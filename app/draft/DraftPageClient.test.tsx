import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DraftPageClient } from "./DraftPageClient";
import type { AvailableStocksByYearAndSector } from "@/lib/season";
import { SECTORS, STOCKS_BY_SECTOR } from "@/data/sectors";
import { AVAILABLE_SIMULATION_YEARS } from "@/lib/draft-reducer";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => {
    throw new Error("DraftPageClient must not call useSearchParams");
  },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeAvailableStocksByYearAndSector(): AvailableStocksByYearAndSector {
  return Object.fromEntries(
    AVAILABLE_SIMULATION_YEARS.map((year) => [
      year,
      Object.fromEntries(SECTORS.map((sector) => [sector, [STOCKS_BY_SECTOR[sector][0]]])),
    ]),
  ) as AvailableStocksByYearAndSector;
}

describe("DraftPageClient", () => {
  it.each([
    { isInformed: true, label: "Informed Draft", intro: /^See all 8 sectors every round/ },
    { isInformed: false, label: "Blind Draft", intro: /^Every round reveals a new year/ },
  ])("renders the $label label and intro from the prop", ({ isInformed, label, intro }) => {
    render(
      <DraftPageClient
        isInformed={isInformed}
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );

    expect(screen.getByText(label, { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText(intro, { selector: "p" })).toBeInTheDocument();
  });

  it.each([true, false])("shows starting prices only when isInformed is true (received %s)", (isInformed) => {
    // Pin every draw to 2015: some fixture stocks (AMZN) have no January
    // price in early years, which would randomly hide one of the 8 prices.
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    render(
      <DraftPageClient
        isInformed={isInformed}
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );

    const prices = screen.queryAllByText(/as of Jan \d{4}/);
    expect(prices).toHaveLength(isInformed ? SECTORS.length : 0);
  });

  it("renders sector chips as non-interactive labels", () => {
    const { container } = render(<DraftPageClient isInformed={false} availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()} />);

    const chipRow = container.querySelector(".flex.flex-wrap.gap-2");

    expect(chipRow).not.toBeNull();

    expect(screen.queryByRole("button", { name: "Technology" })).not.toBeInTheDocument();

    const technologyChip = within(chipRow as HTMLElement).getByText("Technology");
    expect(technologyChip.tagName).toBe("SPAN");
    expect(technologyChip).not.toHaveAttribute("tabindex");
  });
});
