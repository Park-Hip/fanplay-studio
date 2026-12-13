import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { CAPS, MODELS } from "./pipeline-contract.ts";
import { extractScreenshots } from "./reviewer-evidence.ts";
import {
  buildReviewPrompt,
  REVIEW_SCHEMA,
  validateReviewVerdict,
  type ReviewVerdictValue,
} from "./reviewer-prompt.ts";
import type { ReviewerDeps, ReviewModelFn } from "./reviewer-types.ts";

export async function gatherAndCall(input: {
  deps: ReviewerDeps;
  callFn: ReviewModelFn;
  slug: string;
  issue: number;
  pr: number;
  sha: string;
  runId: number;
  diff: string;
  secrets: string[];
}): Promise<ReviewVerdictValue> {
  const briefPath = `games/${input.slug}/BRIEF.md`;
  const brief = await input.deps.github.getFileAtSha(briefPath, input.sha);
  if (!brief || brief.trim().length === 0) throw new Error(`missing ${briefPath} at ${input.sha}`);
  const task = await input.deps.github.getIssue(input.issue);
  if (!task.title.trim()) throw new Error(`task issue #${input.issue} has no title`);
  const changedFiles = await input.deps.github.listChangedFiles(input.pr);
  if (changedFiles.length === 0) throw new Error(`PR #${input.pr} has no changed files`);
  const artifacts = await input.deps.github.listArtifacts(input.runId);
  const artifact = artifacts.find((entry) => entry.name === "e2e-evidence");
  if (!artifact) throw new Error(`missing e2e-evidence artifact for CI run ${input.runId}`);
  const zipBytes = await input.deps.github.downloadArtifactZip(artifact.id);
  const evidenceDir = await mkdtemp(path.join(tmpdir(), "fanplay-reviewer-"));
  try {
    const screenshots = await extractScreenshots(zipBytes, input.slug, evidenceDir);
    if (screenshots.length === 0) {
      throw new Error(`missing e2e-evidence artifact for CI run ${input.runId}`);
    }
    const prompt = buildReviewPrompt({
      slug: input.slug,
      pr: input.pr,
      issue: input.issue,
      sha: input.sha,
      runId: input.runId,
      brief,
      taskTitle: task.title,
      taskBody: task.body ?? "",
      changedFiles,
      screenshotPaths: screenshots.map((shot) => shot.entryPath),
      diff: input.diff,
    });
    const result = await input.callFn({
      model: MODELS.reviewer,
      prompt,
      images: screenshots.map((shot) => shot.filePath),
      schema: REVIEW_SCHEMA,
      validate: validateReviewVerdict,
      timeoutMinutes: CAPS.reviewerCallMinutes,
      secretsToGuard: input.secrets,
    });
    return result.value;
  } finally {
    await rm(evidenceDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
