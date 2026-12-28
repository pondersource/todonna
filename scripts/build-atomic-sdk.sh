#!/usr/bin/env bash
# Adds the Atomic SDK that rs.js loads to public/. Run after `npm run build`.
# The same sources as Ponder Source's other hosted apps, such as webmarks.
set -euo pipefail

output="$(cd "$(dirname "$0")/.." && pwd)/public/atomic-sdk"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

checkout() {
  git init -q "$work/$1"
  git -C "$work/$1" fetch -q --depth=1 "https://github.com/$2.git" "$3"
  git -C "$work/$1" checkout -q FETCH_HEAD
}
checkout storage pondersource/remotestorage.js 607acc5a474c28e08ca3836de71d20c9bdff7ca1
checkout atomic ontola/atomic-server fb640fb54657ef826db8ec7ca55e24587faab1da

cd "$work/atomic/browser"
pnpm="$(node -p "require('./package.json').packageManager.split('+')[0]")"
npx -y "$pnpm" install --frozen-lockfile
npx -y "$pnpm" --filter @tomic/utils build
node "$work/storage/scripts/build-atomic-sdk.mjs" "$work/atomic" "$output"
