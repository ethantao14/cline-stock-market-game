import fs from "node:fs";
import path from "node:path";

import { SECTORS, STOCKS_BY_SECTOR } from "@/data/sectors";
import { AVAILABLE_SIMULATION_YEARS, type SimulationYear } from "@/lib/draft-reducer";
import type { AvailableStocksByYearAndSector } from "@/lib/season";
import type { Sector, Stock } from "@/lib/types";

const HISTORICAL_DATA_DIR = path.resolve(process.cwd(), "data/historical");

type HistoricalPrice = {
  date: string;
  close: number;
};

function hasHistoricalDataForYear(ticker: string, year: SimulationYear): boolean {
  const filePath = path.join(HISTORICAL_DATA_DIR, `${ticker}.json`);

  try {
    const fileContents = fs.readFileSync(filePath, "utf8");
    const data = JSON.parse(fileContents) as HistoricalPrice[];

    return data.some((entry) => entry.date.startsWith(`${year}-01-`)) && data.some((entry) => entry.date.startsWith(`${year + 10}-01-`));
  } catch {
    return false;
  }
}

export function getAvailableStocks(sector: Sector, year: SimulationYear): Stock[] {
  return STOCKS_BY_SECTOR[sector].filter((stock) => hasHistoricalDataForYear(stock.ticker, year));
}

export function getAvailableStocksByYearAndSector(): AvailableStocksByYearAndSector {
  return Object.fromEntries(
    AVAILABLE_SIMULATION_YEARS.map((year) => [
      year,
      Object.fromEntries(SECTORS.map((sector) => [sector, getAvailableStocks(sector, year)])),
    ]),
  ) as AvailableStocksByYearAndSector;
}
