import { keepsEvidence } from "./verify.ts";
import { describe, expect, it } from "vitest";
import { PLAYABLES_VIEWPORT_PROJECTS } from "@fanplay/playables-e2e";
import {
  objectiveCoverage,
  objectiveIds,
  parsePlaywrightReport,
  VIEWPORT_PROJECTS,
  type TestOutcome,
} from "./e2e-report.ts";
import type { Objective } from "./spec.ts";
import { PROJECTS } from "./verify.ts";

const ESC = String.fromCharCode(27);

describe("parsePlaywrightReport", () => {
  it("flattens nested suites into one outcome per project with screenshots and clean errors", () => {
    const outcomes = parsePlaywrightReport({
      suites: [
        {
          title: "gameplay.spec.ts",
          file: "gameplay.spec.ts",
          specs: [
            {
              title: "[AC1] taps",
              file: "gameplay.spec.ts",
              tests: [
                {
                  projectName: "square",
                  status: "expected",
                  results: [
                    {
                      attachments: [
                        { name: "won", path: "/t/won.png", contentType: "image/png" },
                        { name: "trace", path: "/t/trace.zip", contentType: "application/zip" },
                      ],
                    },
                  ],
                },
                {
                  projectName: "phone-portrait",
                  status: "unexpected",
                  results: [
                    { errors: [{ message: `${ESC}[31mExpected 1${ESC}[39m\nReceived 2` }] },
                  ],
                },
              ],
            },
          ],
          suites: [
            {
              file: "nested.ts",
              specs: [{ title: "inner", tests: [{ projectName: "square", status: "skipped" }] }],
            },
          ],
        },
      ],
    });
    expect(outcomes).toEqual([
      {
        file: "gameplay.spec.ts",
        title: "[AC1] taps",
        project: "square",
        status: "passed",
        error: undefined,
        screenshots: [{ name: "won", path: "/t/won.png" }],
      },
      {
        file: "gameplay.spec.ts",
        title: "[AC1] taps",
        project: "phone-portrait",
        status: "failed",
        error: "Expected 1\nReceived 2",
        screenshots: [],
      },
      {
        file: "nested.ts",
        title: "inner",
        project: "square",
        status: "skipped",
        error: undefined,
        screenshots: [],
      },
    ]);
  });
});

describe("objectiveIds", () => {
  it("reads only a leading bracket prefix", () => {
    expect(objectiveIds("[AC1] taps")).toEqual(["AC1"]);
    expect(objectiveIds("[AC2][AC10] both")).toEqual(["AC2", "AC10"]);
    expect(objectiveIds("taps [AC1]")).toEqual([]);
    expect(objectiveIds("[AC0] zero")).toEqual([]);
  });
});

describe("objectiveCoverage", () => {
  const objectives: Objective[] = [
    { id: "AC1", action: "a", expected: "b", verify: "test" },
    { id: "AC2", action: "a", expected: "b", verify: "playthrough" },
    { id: "AC3", action: "a", expected: "b", verify: "visual" },
    { id: "AC4", action: "a", expected: "b", verify: "test" },
  ];
  const run = (title: string, project: string, status: TestOutcome["status"]): TestOutcome => ({
    file: "f",
    title,
    project,
    status,
    screenshots: [],
  });

  it("keeps the Playables projects in sync with the E2E package", () => {
    expect(PROJECTS).toEqual(PLAYABLES_VIEWPORT_PROJECTS.map((project) => project.name));
    expect(VIEWPORT_PROJECTS).toEqual(PROJECTS);
  });

  it("passes only with a passing run in every viewport and never drops an unproven objective", () => {
    const outcomes = [
      ...PROJECTS.map((p) => run("[AC1] taps", p, "passed")),
      ...PROJECTS.slice(0, 2).map((p) =>
        run("clears levels 1-3 by tapping the real UI (@playthrough)", p, "passed"),
      ),
    ];
    const coverage = objectiveCoverage(objectives, outcomes, PROJECTS);
    expect(coverage.map((o) => [o.id, o.status])).toEqual([
      ["AC1", "passed"],
      ["AC2", "unverified"],
      ["AC3", "unverified"],
      ["AC4", "unverified"],
    ]);
    expect(coverage[1]?.detail).toBe("playthrough contract did not pass in square");
  });

  it("fails an objective when any of its runs fails", () => {
    const outcomes = [
      run("[AC1] taps", "square", "failed"),
      run("[AC1] taps", "phone-portrait", "passed"),
    ];
    expect(objectiveCoverage(objectives.slice(0, 1), outcomes, PROJECTS)[0]).toMatchObject({
      status: "failed",
      detail: "[AC1] taps [square]",
    });
  });
});

describe("keepsEvidence", () => {
  it("keeps screenshots of every test but the seeded monkey test", () => {
    expect(keepsEvidence("[AC4] running out of moves loses")).toBe(true);
    expect(keepsEvidence("plays every level from the spec solutions @playthrough")).toBe(true);
    expect(
      keepsEvidence(
        "survives deterministic seeded monkey input without errors or invariant violations (@monkey)",
      ),
    ).toBe(false);
  });
});
