export const USAGE = `Fanplay game factory

  pnpm factory new <slug> --title "<title>"   Create games/<slug> from the template
  pnpm factory verify <slug|template> [--timeout <sec>]
                                              Run all checks once, with live progress and a 1200s deadline
  pnpm factory verify-status <slug|template> [--json]
                                              Inspect the current or most recent verify run and its full log path
  pnpm factory verify-stop <slug|template>     Cancel that target's run and wait for process cleanup
  pnpm factory package <slug>                 Zip the verified build for the Developer Portal
  pnpm factory preview <slug>                 Publish the verified build to the preview site
  pnpm factory sync-contract <slug>           Copy the template's contract files into a game
  pnpm factory check-contracts                Fail if any game's contract files differ from the template
  pnpm factory eval-gates                     Run the anti-cheating gate regression eval suite
  pnpm factory ci-scope [--event <name>] [--base <ref>] [--head <ref>] [--run]
                                              Resolve (or --run) E2E scope for a PR diff
  pnpm factory pr-policy [--pr <n>]            Check game PR policy via git diff (runs inside CI check)
  pnpm factory list                           Games, status and last verdict
  pnpm factory pr-body <slug> --issue <n> --summary "<change>" [--replaced-test "<old>=><new>"] [--output <file> | --stdout]
                                              Generate PR body into games/<slug>/.factory/pr-body.md by default
  pnpm factory pr-check <pr> [--allow-merged]  Check game PR metadata, scope, test gate and CI for Reviewer
  pnpm factory tick <slug> [--thread <id>] [--dry-run] [--json]
                                               Reconcile one game and dispatch via local OpenMausBot API (no CI wait)
  pnpm factory tick --all [--dry-run] [--json] Reconcile every active game/* branch
  pnpm factory next <slug> [--timeout <sec>] [--interval <sec>] [--json]
                                               Inspect or wait on CI interactively and print the next handoff
  pnpm factory report <slug> [--mausbot-log <path>] [--pause "<start>..<end>"] [--json]
                                               Generate metrics and cost Markdown tables for a game
  pnpm factory export-log <slug> [--thread <id>] [--mausbot-dir <dir>] [--out-dir <dir>] [--json]
                                               Export and redact MausBot logs (usage.jsonl, spans.jsonl, chat.md)

Exit codes: 0 PASS/ok, 1 FAIL, 2 usage error, 3 BLOCKED.`;
