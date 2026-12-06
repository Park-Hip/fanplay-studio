#!/usr/bin/env node
// Node 24 strips TypeScript types natively, so the package needs no build step.
await import("../src/cli.ts");
