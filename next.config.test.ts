// @vitest-environment node
import { describe, expect, it } from "vitest";

import nextConfig from "./next.config";

describe("Next.js redirects", () => {
  it("temporarily redirects the legacy informed query to the static route", async () => {
    expect(nextConfig.redirects, "redirects() must be configured").toBeTypeOf("function");
    if (!nextConfig.redirects) {
      throw new Error("redirects() must be configured");
    }

    const redirects = await nextConfig.redirects();

    expect(redirects).toContainEqual({
      source: "/draft",
      has: [{ type: "query", key: "mode", value: "informed" }],
      destination: "/draft/informed",
      permanent: false,
    });
  });
});
