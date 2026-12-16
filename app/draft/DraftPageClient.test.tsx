import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { DraftPageClient } from "./DraftPageClient";
import type { AvailableStocksByYearAndSector } from "@/lib/season";
import { SECTORS, STOCKS_BY_SECTOR } from "@/data/sectors";
import { AVAILABLE_SIMULATION_YEARS } from "@/lib/draft-reducer";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => {
    throw new Error("DraftPageClient must not call useSearchParams");
  },
}));

afterEach(() => {
  cleanup();
  push.mockReset();
  vi.restoreAllMocks();
});

describe("DraftPageClient Enter-key focus handling", () => {
  function stockCard(sector: (typeof SECTORS)[number], pressed?: boolean) {
    return within(screen.getByRole("region", { name: new RegExp(`^${sector} sector(?:,|$)`) }))
      .getByRole("button", pressed === undefined ? {} : { pressed });
  }

  function selectPick() {
    render(
      <DraftPageClient
        isInformed
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );
    const selected = stockCard(SECTORS[0], false);
    fireEvent.click(selected);
    expect(selected).toHaveAttribute("aria-pressed", "true");
    expect(selected).toBeEnabled();
    expect(screen.getByRole("button", { name: "Confirm Draft Pick" })).toBeEnabled();
    return selected;
  }

  function pressEnter(target: HTMLElement) {
    expect(target).toHaveFocus();
    const event = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    fireEvent(target, event);
    return event;
  }

  it("confirms when Enter is pressed on the selected stock card", () => {
    const selected = selectPick();
    selected.focus();

    const event = pressEnter(selected);

    expect(event.defaultPrevented).toBe(true);
    expect(stockCard(SECTORS[0])).toBeDisabled();
  });

  it("confirms when Enter is pressed with focus on document.body", () => {
    const selected = selectPick();
    selected.focus();
    selected.blur();

    const event = pressEnter(document.body);

    expect(event.defaultPrevented).toBe(true);
    expect(stockCard(SECTORS[0])).toBeDisabled();
  });

  it("leaves Enter on an unselected stock card in another sector to native activation", () => {
    selectPick();
    const other = stockCard(SECTORS[1], false);
    other.focus();

    const event = pressEnter(other);

    expect.soft(event.defaultPrevented).toBe(false);
    expect.soft(stockCard(SECTORS[0])).toBeEnabled();
    expect.soft(stockCard(SECTORS[1])).toBeEnabled();
  });

  it("leaves Enter on Reset Draft to native activation without confirming the pick", () => {
    selectPick();
    fireEvent.click(screen.getByRole("button", { name: "Confirm Draft Pick" }));
    expect(stockCard(SECTORS[0])).toBeDisabled();
    const selected = stockCard(SECTORS[1], false);
    expect(selected).toBeEnabled();
    fireEvent.click(selected);
    expect(selected).toHaveAttribute("aria-pressed", "true");
    const reset = screen.getByRole("button", { name: "Reset Draft" });
    expect(reset).toBeEnabled();
    reset.focus();

    const event = pressEnter(reset);

    expect.soft(event.defaultPrevented).toBe(false);
    expect.soft(stockCard(SECTORS[1])).toBeEnabled();
  });

  it("leaves Enter on another pressed button to native activation without confirming the pick", () => {
    selectPick();
    const theme = document.createElement("button");
    theme.type = "button";
    theme.setAttribute("aria-pressed", "true");
    theme.textContent = "Theme";
    document.body.appendChild(theme);
    onTestFinished(() => theme.remove());
    theme.focus();

    const event = pressEnter(theme);

    expect.soft(event.defaultPrevented).toBe(false);
    expect.soft(stockCard(SECTORS[0])).toBeEnabled();
  });

  it("leaves Enter on Confirm Draft Pick to native activation without also confirming", () => {
    selectPick();
    const confirm = screen.getByRole("button", { name: "Confirm Draft Pick" });
    confirm.focus();

    const event = pressEnter(confirm);

    expect.soft(event.defaultPrevented).toBe(false);
    expect.soft(stockCard(SECTORS[0])).toBeEnabled();
  });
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
  it("keeps the year banner through seven picks and shows completion while navigating after eight", async () => {
    render(
      <DraftPageClient
        isInformed
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );

    for (let round = 0; round < 8; round += 1) {
      if (round === 7) {
        const banner = screen.getByText(/^Picking for \d{4}$/, { selector: "p" });
        const year = banner.textContent?.match(/\d{4}$/)?.[0];
        expect(screen.getByText(`Year ${year}`, { exact: true })).toBeInTheDocument();
        expect(push).not.toHaveBeenCalled();
      }

      const sector = screen.getByRole("region", { name: `${SECTORS[round]} sector` });
      const stock = within(sector).getByRole("button");
      expect(stock).toBeEnabled();
      fireEvent.click(stock);
      const confirm = screen.getByRole("button", { name: "Confirm Draft Pick" });
      expect(confirm).toBeEnabled();
      await act(async () => {
        fireEvent.click(confirm);
      });
    }

    expect.soft(screen.queryByText("Draft complete", { exact: true, selector: "p" })).toBeInTheDocument();
    expect.soft(screen.queryByText("Loading your results...", { exact: true })).toBeInTheDocument();
    expect.soft(screen.queryByText(/^Year(?:\s|$)/)).not.toBeInTheDocument();
    expect.soft(screen.queryByText("Drawing this round's year...", { exact: true })).not.toBeInTheDocument();
    expect.soft(screen.queryByText(/Picking for/)).not.toBeInTheDocument();
    expect.soft(push).toHaveBeenCalledWith("/results");
  });

  it("server renders the banner with a blank year and no stock choices", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <DraftPageClient
        isInformed
        availableStocksByYearAndSector={makeAvailableStocksByYearAndSector()}
      />,
    );
    document.body.appendChild(container);
    onTestFinished(() => container.remove());
    const board = within(container);

    expect(container).not.toHaveTextContent("Loading draft board");
    expect(container).not.toHaveTextContent("Generating this round");
    expect(board.getByText("Round Year")).toBeInTheDocument();
    expect(board.getByText(/^Picking for\s*$/, { selector: "p" })).toBeInTheDocument();
    expect(board.getByText(/^Year\s*$/)).toBeInTheDocument();
    expect(board.getByText("Drawing this round's year...")).toBeInTheDocument();
    expect(board.queryByText(/evaluated using/)).not.toBeInTheDocument();
    // The cards and the confirm panel only appear after the draw.
    const reset = board.getByRole("button", { name: "Reset Draft" });
    expect(reset).toBeDisabled();
    expect(board.getAllByRole("button")).toEqual([reset]);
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
    const recoverableErrors: unknown[] = [];
    let root: Root | undefined;

    try {
      await act(async () => {
        // React 19 reports hydration mismatches here, not through console.error.
        root = hydrateRoot(container, page, {
          onRecoverableError: (error) => recoverableErrors.push(error),
        });
      });

      expect(recoverableErrors).toEqual([]);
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
