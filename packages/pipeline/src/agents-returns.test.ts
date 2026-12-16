import { describe, expect, it } from "vitest";
import { parseProducerReturn } from "./agents.ts";

describe("producer routing protocol", () => {
  it("preserves asset and infrastructure blockers across a JSON return", () => {
    const raw = JSON.parse(
      JSON.stringify({
        status: "done",
        summary: "The art needs repair and the provider is unavailable.",
        issues: [
          {
            owner: "assets",
            message: "The tree PNG does not match the sample.",
            assetIds: ["tree"],
            evidence: [".playtest/verify/current/evidence/tree.png"],
          },
          { owner: "infra", message: "The image service is unavailable." },
          { owner: "design", message: "The crop clips the canopy." },
          { owner: "implement", message: "The tree is hidden behind the board." },
        ],
      }),
    ) as unknown;
    const returned = parseProducerReturn(raw);
    if (typeof returned === "string") throw new Error(returned);
    expect(returned.issues.map((item) => item.owner)).toEqual([
      "assets",
      "infra",
      "design",
      "implement",
    ]);
    expect(returned.issues[0]).toMatchObject({
      assetIds: ["tree"],
      evidence: [".playtest/verify/current/evidence/tree.png"],
    });
  });

  it.each([
    null,
    { owner: "unknown", message: "Still blocking" },
    { owner: "assets", message: "" },
  ])("rejects malformed blockers rather than dropping them: %j", (entry) => {
    expect(typeof parseProducerReturn({ status: "done", summary: "Review", issues: [entry] })).toBe(
      "string",
    );
  });

  it("rejects a non-array issue payload", () => {
    expect(
      parseProducerReturn({ status: "done", summary: "Review", issues: { owner: "assets" } }),
    ).toBe("issues must be an array");
  });
});
