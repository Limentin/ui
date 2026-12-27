#!/usr/bin/env bash
# Everything that CI runs. The browser tests need the engine next to this folder, or LIMENTIN.
set -euo pipefail
cd "$(dirname "$0")"

pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
