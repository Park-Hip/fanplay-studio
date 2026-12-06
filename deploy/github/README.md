# Cáº¥u hÃ¬nh GitHub Ruleset `game/*` vÃ  kiá»ƒm chá»©ng ADR-004

ThÆ° má»¥c nÃ y lÆ°u payload chuáº©n cho Ruleset báº£o vá»‡ nhÃ¡nh `game/*` theo [ADR-004](../../docs/engineering/adr/adr-004-split-pr-policy-and-native-merge-gate.md):

- `ruleset-game-policy-test.json`: ruleset thá»­ nghiá»‡m chá»‰ nháº¯m vÃ o `refs/heads/game/_policy-test` Ä‘á»ƒ cháº¡y Ä‘á»§ 6 ká»‹ch báº£n kiá»ƒm chá»©ng trÆ°á»›c khi báº­t cho toÃ n bá»™ `game/*`.
- `ruleset-game.json`: ruleset chÃ­nh thá»©c cho `refs/heads/game/*` (cáº­p nháº­t ruleset `Fanplay game CI`, `id: 28666028`):
  - Cáº¥m xÃ³a nhÃ¡nh (`deletion`) vÃ  cáº¥m force-push (`non_fast_forward`).
  - Báº¯t buá»™c Pull Request vá»›i `required_approving_review_count: 1`, `require_code_owner_review: true` (`.github/CODEOWNERS` gÃ¡n `games/** @parkhip-bot-junior`), `dismiss_stale_reviews_on_push: true`.
  - Báº¯t buá»™c required check `check` tá»« GitHub Actions (`integration_id: 15368`, `strict_required_status_checks_policy: true`, `do_not_enforce_on_create: true`).
  - Admin (`Park-Hip`, `actor_id: 136546121`) chá»‰ Ä‘Æ°á»£c bypass á»Ÿ cháº¿ Ä‘á»™ `pull_request` (khÃ´ng push tháº³ng); dÃ¹ng Ä‘á»ƒ gá»™p PR Ä‘á»“ng bá»™ `sync/* -> game/<slug>`.

## 1. Báº­t `allow_auto_merge` cho repository

```sh
gh api -X PATCH repos/Park-Hip/fanplay-studio -F allow_auto_merge=true --jq .allow_auto_merge
```

## 2. Cháº¡y 6 ká»‹ch báº£n kiá»ƒm chá»©ng trÃªn `game/_policy-test` (sau khi PR `.github/CODEOWNERS` + `pr-policy` vÃ o `main`)

1. Táº¡o nhÃ¡nh thá»­ tá»« `origin/main` vÃ  báº­t ruleset thá»­ nghiá»‡m:

   ```sh
   git fetch origin
   git push origin origin/main:refs/heads/game/_policy-test
   TEST_RULESET_ID=$(gh api -X POST repos/Park-Hip/fanplay-studio/rulesets \
     --input deploy/github/ruleset-game-policy-test.json --jq .id)
   echo "Created test ruleset: $TEST_RULESET_ID"
   ```

2. Kiá»ƒm chá»©ng 6 ca cá»§a ADR-004 trÃªn nhÃ¡nh `issue/<n>-tap-dot -> game/_policy-test` (lá»‡nh `pr-policy` há»— trá»£ nhÃ¡nh Ä‘Ã­ch `game/_policy-test` kiá»ƒm trá»±c tiáº¿p thÆ° má»¥c `games/tap-dot/`):
   - **Ca 1 (vi pháº¡m cá»•ng `pr-policy`):** má»Ÿ PR xÃ³a test, thÃªm `test.skip`, sá»­a `games/tap-dot/readiness.allow.json` hoáº·c sá»­a file contract â†’ job `check` FAIL ngay á»Ÿ bÆ°á»›c `Check game PR policy`.
   - **Ca 2 (CI xanh, chÆ°a cÃ³ review):** sá»­a há»£p lá»‡ trong `games/tap-dot/`, báº­t `gh pr merge <pr> --auto --squash`, chá» `check` xanh â†’ GitHub giá»¯ tráº¡ng thÃ¡i chá» review, khÃ´ng gá»™p.
   - **Ca 3 (approve tá»« tÃ i khoáº£n khÃ´ng pháº£i code owner):** duyá»‡t tá»« tÃ i khoáº£n khÃ¡c `@parkhip-bot-junior` â†’ GitHub váº«n cháº·n gá»™p vÃ¬ thiáº¿u Code Owner review.
   - **Ca 4 (approve rá»“i push commit má»›i):** `@parkhip-bot-junior` cháº¡y `gh pr review <pr> --approve`, sau Ä‘Ã³ push commit má»›i lÃªn nhÃ¡nh PR â†’ approval cÅ© tá»± bá»‹ dismiss (`DISMISSED`).
   - **Ca 5 (sá»­a thÃ¢n PR kÃ­ch hoáº¡t láº¡i `check`):** Ä‘áº·t thÃ¢n PR sai máº«u Ä‘á»ƒ `check` Ä‘á», rá»“i `gh pr edit <pr> --body-file ...` cho Ä‘Ãºng máº«u mÃ  khÃ´ng push commit má»›i â†’ sá»± kiá»‡n `pull_request.edited` tá»± cháº¡y láº¡i `check` vÃ  xanh.
   - **Ca 6 (auto-merge & `sync/*` bypass):** khi `check` xanh vÃ  `@parkhip-bot-junior` cháº¡y `gh pr review <pr> --approve`, auto-merge tá»± squash merge PR vÃ o `game/_policy-test`. Má»Ÿ thÃªm má»™t PR `sync/_policy-test-main -> game/_policy-test` vÃ  xÃ¡c nháº­n admin (`Park-Hip`) gá»™p Ä‘Æ°á»£c qua pull request bypass khi `check` xanh.

3. Dá»n nhÃ¡nh thá»­ vÃ  nÃ¢ng cáº¥p ruleset `game/*` chÃ­nh thá»©c (`id: 28666028`):

   ```sh
   gh api -X DELETE "repos/Park-Hip/fanplay-studio/rulesets/$TEST_RULESET_ID"
   git push origin --delete game/_policy-test

   gh api -X PUT repos/Park-Hip/fanplay-studio/rulesets/28666028 \
     --input deploy/github/ruleset-game.json
   ```

<!-- policy-test sync check -->
