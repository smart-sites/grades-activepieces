#!/usr/bin/env bash
# Builds, lints, tests and bundles the piece inside a pinned Activepieces checkout, the way Activepieces builds its own
# pieces (turbo build + lint, then `npm run build-piece`, a self-contained bundle). Output: dist/ (ready for npm publish).
set -euo pipefail

AP_REF="${AP_REF:-5bb0f4a575bbe2dd4e0ee761751cc8a71a051278}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${WORK:-$REPO/.activepieces}"
NAME="$(node -p 'require(process.argv[1]).name' "$REPO/package.json")"

if [ ! -d "$WORK/.git" ]; then
  git init -q "$WORK"
  git -C "$WORK" remote add origin https://github.com/activepieces/activepieces.git
fi
git -C "$WORK" fetch -q --depth 1 origin "$AP_REF"
git -C "$WORK" -c advice.detachedHead=false checkout -q -f FETCH_HEAD

DEST="$WORK/packages/pieces/community/grades"
rm -rf "$DEST"
mkdir -p "$DEST"
cp -R "$REPO/src" "$REPO/package.json" "$REPO/tsconfig.json" "$REPO/tsconfig.lib.json" "$REPO/.eslintrc.json" "$REPO/README.md" "$DEST/"
node "$REPO/scripts/register-path.cjs" "$WORK" "$NAME"

cd "$WORK"
command -v bun >/dev/null || npm install -g bun@1.4.5
bun install --filter activepieces --filter @activepieces/cli --filter "$NAME"
npx turbo run build --filter="$NAME"
npx turbo run lint --filter="$NAME"
node "$REPO/test/mock.test.cjs" "$DEST"
npm run build-piece grades

rm -rf "$REPO/dist"
mkdir -p "$REPO/dist"
cp -R "$DEST/dist/src" "$DEST/dist/package.json" "$REPO/dist/"
node "$REPO/scripts/finalize-manifest.cjs" "$REPO/dist/package.json" "$REPO/package.json"
cp "$REPO/README.md" "$REPO/LICENSE" "$REPO/dist/"
echo "Bundled $NAME into $REPO/dist"
