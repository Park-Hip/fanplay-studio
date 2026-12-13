import { selectLatestCiRun } from "./game-pr.ts";
import {
  LABELS,
  isValidSlug,
  parseTaskBranch,
  pickStateComment,
  reviewMarker,
} from "./pipeline-contract.ts";
import type { ReconcileClient } from "./webhook-github.ts";
import type { WebhookJob } from "./webhook-events.ts";

export const REVIEWER_LOGIN = "parkhip-bot-junior";
const SHA_RE = /^[0-9a-fA-F]{40}$/;

export interface ReconcileOptions {
  client: ReconcileClient;
  appSlug: string;
  enqueue: (job: WebhookJob) => boolean;
  logger?: ((line: string) => void) | undefined;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Rebuilds missing work from GitHub: idea issues with no picked state comment
 * from the App bot or still in the planning state, and game PRs whose latest
 * CI run succeeded with no reviewer review marker for the head SHA. A failure
 * on one item does not stop the rest.
 */
export async function reconcileOpenWork(options: ReconcileOptions): Promise<WebhookJob[]> {
  const logger =
    options.logger ??
    ((line: string) => {
      console.log(line);
    });
  const queued: WebhookJob[] = [];
  const enqueue = (job: WebhookJob): void => {
    if (options.enqueue(job)) queued.push(job);
  };

  if (options.appSlug) {
    const botLogin = `${options.appSlug}[bot]`;
    let issues: readonly { number: number }[] = [];
    try {
      issues = await options.client.listOpenIdeaIssues();
    } catch (error) {
      logger(`[webhook] reconcile ideas failed: ${errorText(error)}`);
    }
    for (const issue of [...issues].sort((a, b) => a.number - b.number)) {
      try {
        const comments = await options.client.listIssueComments(issue.number);
        const picked = pickStateComment([...comments], botLogin);
        if (picked && picked.state.status !== "planning") continue;
        const events = await options.client.listIssueEvents(issue.number);
        let sender: string | null = null;
        for (let index = events.length - 1; index >= 0; index--) {
          const event = events[index];
          if (event?.event === "labeled" && event.labelName === LABELS.idea) {
            sender = event.actorLogin;
            break;
          }
        }
        if (!sender) continue;
        enqueue({ kind: "plan", idea: issue.number, sender });
      } catch (error) {
        logger(`[webhook] reconcile idea #${issue.number} failed: ${errorText(error)}`);
      }
    }
  }

  let pulls: Awaited<ReturnType<ReconcileClient["listOpenPullRequests"]>> = [];
  try {
    pulls = await options.client.listOpenPullRequests();
  } catch (error) {
    logger(`[webhook] reconcile pull requests failed: ${errorText(error)}`);
  }
  for (const pr of [...pulls].sort((a, b) => a.number - b.number)) {
    try {
      if (!pr.baseRef.startsWith("game/")) continue;
      if (!isValidSlug(pr.baseRef.slice("game/".length))) continue;
      if (!parseTaskBranch(pr.headRef)) continue;
      if (!SHA_RE.test(pr.headSha)) continue;
      const runs = await options.client.listCiRuns(pr.headSha, pr.headRef);
      const latest = selectLatestCiRun([...runs], pr.headSha, pr.headRef);
      if (!latest) continue;
      if (latest.status !== undefined && latest.status !== "completed") continue;
      if (latest.conclusion !== "success") continue;
      const reviews = await options.client.listPullReviews(pr.number);
      const marker = reviewMarker(pr.headSha);
      const reviewed = reviews.some(
        (review) => review.authorLogin === REVIEWER_LOGIN && review.body.includes(marker),
      );
      if (reviewed) continue;
      enqueue({ kind: "review", pr: pr.number });
    } catch (error) {
      logger(`[webhook] reconcile PR #${pr.number} failed: ${errorText(error)}`);
    }
  }
  return queued;
}
