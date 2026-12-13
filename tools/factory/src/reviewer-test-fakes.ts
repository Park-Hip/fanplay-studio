import { strToU8, zipSync } from "fflate";
import type {
  ArtifactSummary,
  CiRunSummary,
  CommentEntry,
  PostReviewPayload,
  PullRequestSummary,
  ReviewEntry,
  ReviewerGitHub,
  TaskIssueSummary,
} from "./reviewer-github.ts";

export const TEST_SHA = "a".repeat(40);
export const OTHER_SHA = "b".repeat(40);
export const TEST_SLUG = "test-game";

export function defaultScreenshotEntries(slug: string = TEST_SLUG): string[] {
  const entries: string[] = [];
  for (const viewport of ["phone-portrait", "desktop-landscape", "square"]) {
    for (let i = 1; i <= 6; i += 1) {
      entries.push(`games/${slug}/test-results/playthrough-${viewport}/shot-${viewport}-${i}.png`);
    }
    for (let i = 1; i <= 3; i += 1) {
      entries.push(`games/${slug}/test-results/monkey-${viewport}/monkey-${viewport}-${i}.png`);
    }
  }
  return entries;
}

export function successfulRun(): CiRunSummary {
  return {
    id: 4242,
    name: "CI",
    path: ".github/workflows/ci.yml",
    event: "pull_request",
    conclusion: "success",
    status: "completed",
    head_sha: TEST_SHA,
  };
}

export class FakeGitHub implements ReviewerGitHub {
  headSha = TEST_SHA;
  headShaAfterFirstGet: string | undefined;
  getPrCalls = 0;
  baseRef = `game/${TEST_SLUG}`;
  headRef = `issue/7-${TEST_SLUG}`;
  state = "open";
  draft = false;
  merged = false;
  reviews: ReviewEntry[] = [];
  comments: CommentEntry[] = [];
  diffText = "diff --git a/games/test-game/src/main.ts b/games/test-game/src/main.ts\n+code";
  brief: string | null = "# BRIEF test-game\n- criterion one";
  issueTitle = "[test-game] #1: build the thing";
  issueBody = "Build the thing and prove it in tests.";
  files = [`games/${TEST_SLUG}/src/main.ts`];
  runs: CiRunSummary[] = [successfulRun()];
  artifacts: ArtifactSummary[] = [{ id: 99, name: "e2e-evidence" }];
  zipEntries: string[] = defaultScreenshotEntries();
  artifactRunIds: number[] = [];
  postedReviews: { pr: number; payload: PostReviewPayload }[] = [];
  postedComments: { pr: number; body: string }[] = [];

  getPr(): Promise<PullRequestSummary> {
    this.getPrCalls += 1;
    const sha =
      this.getPrCalls >= 2 && this.headShaAfterFirstGet !== undefined
        ? this.headShaAfterFirstGet
        : this.headSha;
    return Promise.resolve({
      state: this.state,
      draft: this.draft,
      merged: this.merged,
      base: { ref: this.baseRef },
      head: { ref: this.headRef, sha },
    });
  }

  listReviews(): Promise<ReviewEntry[]> {
    return Promise.resolve(this.reviews);
  }

  listComments(): Promise<CommentEntry[]> {
    return Promise.resolve(this.comments);
  }

  getDiff(): Promise<string> {
    return Promise.resolve(this.diffText);
  }

  getFileAtSha(filePath: string): Promise<string | null> {
    return Promise.resolve(filePath.endsWith("BRIEF.md") ? this.brief : null);
  }

  getIssue(): Promise<TaskIssueSummary> {
    return Promise.resolve({ title: this.issueTitle, body: this.issueBody });
  }

  listChangedFiles(): Promise<string[]> {
    return Promise.resolve(this.files);
  }

  getRun(runId: number): Promise<CiRunSummary> {
    const run = this.runs.find((entry) => entry.id === runId);
    if (!run) return Promise.reject(new Error(`run ${runId} not found`));
    return Promise.resolve(run);
  }

  listRunsForHead(): Promise<CiRunSummary[]> {
    return Promise.resolve(this.runs);
  }

  listArtifacts(runId: number): Promise<ArtifactSummary[]> {
    this.artifactRunIds.push(runId);
    return Promise.resolve(this.artifacts);
  }

  downloadArtifactZip(): Promise<Uint8Array> {
    const entries: Record<string, Uint8Array> = {};
    for (const entry of this.zipEntries) entries[entry] = strToU8("png-bytes");
    return Promise.resolve(zipSync(entries));
  }

  postReview(pr: number, payload: PostReviewPayload): Promise<void> {
    this.postedReviews.push({ pr, payload });
    return Promise.resolve();
  }

  postComment(pr: number, body: string): Promise<void> {
    this.postedComments.push({ pr, body });
    return Promise.resolve();
  }
}
