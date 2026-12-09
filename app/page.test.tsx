import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Home from "@/app/page";

afterEach(() => {
  cleanup();
});

function renderInformedNote() {
  render(<Home />);
  return screen.getByText(/informed mode/i, { selector: "p" });
}

describe("Home informed mode note", () => {
  it("says informed mode shows each stock's starting price", () => {
    const note = renderInformedNote();

    expect(note).toHaveTextContent(
      /informed mode shows each stock['’]s starting price/i,
    );
  });

  it("contains neither an em dash nor an en dash", () => {
    const note = renderInformedNote();

    expect(note).not.toHaveTextContent(/[\u2014\u2013]/);
  });

  it("does not mention an assigned year or call the year unpredictable", () => {
    const note = renderInformedNote();

    expect(note).not.toHaveTextContent(/assigned year/i);
    expect(note).not.toHaveTextContent(/(?<![-\w])year\b[^.]*unpredictable/i);
  });

  it("says the outcome stays hidden or unknown until the results", () => {
    const note = renderInformedNote();

    expect(note).toHaveTextContent(
      /\boutcome\b[^.!?;]*\b(?:hidden|unknown)\b[^.!?;]*\buntil\b[^.!?;]*\bresults\b/i,
    );
  });
});

describe("Home main landmark", () => {
  it("has exactly one main landmark containing the page heading and both draft links", () => {
    render(<Home />);

    const landmarks = screen.getAllByRole("main");

    expect(landmarks).toHaveLength(1);
    expect(landmarks[0]).toContainElement(
      screen.getByRole("heading", { level: 1 }),
    );
    expect(landmarks[0]).toContainElement(
      screen.getByRole("link", { name: /^Start the draft$/ }),
    );
    expect(landmarks[0]).toContainElement(
      screen.getByRole("link", { name: /^Start an informed draft$/ }),
    );
  });
});

describe("Home draft links", () => {
  it.each([
    { name: /^Start the draft$/, href: "/draft" },
    { name: /^Start an informed draft$/, href: "/draft/informed" },
  ])("links $name to $href", ({ name, href }) => {
    render(<Home />);

    expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
  });
});
