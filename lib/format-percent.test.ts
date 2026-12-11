import { describe, expect, it } from "vitest"

import { formatSignedPercent } from "./format-percent"

describe("formatSignedPercent", () => {
  it.each([
    [12.3, "+12.30%"],
    [12.346, "+12.35%"],
    [-1.23, "-1.23%"],
    [-45.6, "-45.60%"],
    [0, "+0.00%"],
    [-0, "+0.00%"],
    [0.004, "+0.00%"],
    [-0.001, "+0.00%"],
    [-0.004, "+0.00%"],
    // Just past the cutoff: rounds away from zero, so the minus sign stays.
    [-0.006, "-0.01%"],
  ])("formats %s as %s", (value, expected) => {
    expect(formatSignedPercent(value)).toBe(expected)
  })
})
