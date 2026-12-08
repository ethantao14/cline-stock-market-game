import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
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
  it("server renders the board with a blank year and disabled draft controls", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <DraftPageClient
        isInformed
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );
    const board = within(container);

    expect(container).not.toHaveTextContent("Loading draft board");
    expect(container).not.toHaveTextContent("Generating this round");
    expect(board.getByText("Round Year")).toHaveTextContent("Round Year");
    const banner = board.getByText(/^Picking for\s*$/, { selector: "p" });
    expect(banner.textContent).toMatch(/^Picking for\s*$/);
    expect(banner).not.toHaveTextContent(/\d{4}/);
    expect(board.getByText("Drawing this round's year...")).toHaveTextContent("Drawing this round's year...");
    expect(board.queryByText(/evaluated using/)).not.toBeInTheDocument();
    const reset = board.getByRole("button", { name: "Reset Draft" });
    const confirm = board.getByRole("button", { name: "Confirm Draft Pick" });
    expect(reset).toBeDisabled();
    expect(confirm).toBeDisabled();
    expect(board.getAllByRole("button")).toEqual([reset, confirm]);
    expect(board.queryAllByRole("region", { name: / sector$/ })).toHaveLength(0);
  });

  it("client renders the drawn year, historical performance text, and stock cards", () => {
    render(
      <DraftPageClient
        isInformed
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );

    const banner = screen.getByText(/^Picking for (199\d|20(0\d|1[0-5]))$/, { selector: "p" });
    const year = banner.textContent?.match(/\d{4}$/)?.[0];
    expect(screen.getByText(
      `Your picks in this round will be evaluated using ${year} historical performance.`,
    )).toBeInTheDocument();
    expect(screen.queryByText("Drawing this round's year...")).not.toBeInTheDocument();
    expect(screen.queryByText(/Loading draft board|Generating this round/)).not.toBeInTheDocument();
    for (const sector of SECTORS) {
      const card = screen.getByRole("region", { name: `${sector} sector` });
      expect(within(card).getByRole("button")).toBeEnabled();
    }
  });

  it("hydrates the existing banner paragraph and fills in its year without a mismatch", async () => {
    const page = (
      <DraftPageClient
        isInformed
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.appendChild(container);
    const serverBanner = within(container).queryByText(/^Picking for/, { selector: "p" });
    const consoleError = vi.spyOn(console, "error");
    let root: Root | undefined;

    try {
      await act(async () => {
        root = hydrateRoot(container, page);
      });

      const hydrationErrors = consoleError.mock.calls.filter((args) =>
        args.some((arg: unknown) => /hydrat|server rendered|server HTML|did not match/i.test(String(arg))),
      );
      expect(hydrationErrors).toEqual([]);
      const clientBanner = within(container).getByText(
        /^Picking for (199\d|20(0\d|1[0-5]))$/,
        { selector: "p" },
      );
      expect(clientBanner).toBe(serverBanner);
    } finally {
      await act(async () => {
        root?.unmount();
      });
      container.remove();
    }
  });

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
