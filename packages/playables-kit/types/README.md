# Official Playables SDK typings

`ytgame.d.ts` is the official TypeScript declaration file for the YouTube Playables SDK.
It is published by Google under the Apache License 2.0 at
https://www.youtube.com/playablesportal/static/youtube_ytgame_web_deploy_mpm_files/index.d.ts
and is vendored here unchanged.

It is only used at the type level, to prove that `PlayablesHost` in `src/host.ts` stays compatible with the real SDK.
Refresh it with:

```sh
curl -sSL -o packages/playables-kit/types/ytgame.d.ts \
  https://www.youtube.com/playablesportal/static/youtube_ytgame_web_deploy_mpm_files/index.d.ts
pnpm typecheck
```
