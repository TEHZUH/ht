#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Building web bundle and syncing into Android..."
npm run android:sync

echo "==> Building Android App Bundle (.aab) via Gradle..."
./android/gradlew -p android bundleRelease "$@"

AAB_SRC="$ROOT_DIR/android/app/build/outputs/bundle/release/app-release.aab"
if [[ ! -f "$AAB_SRC" ]]; then
  echo "ERROR: Expected AAB not found at $AAB_SRC" >&2
  exit 1
fi

VERSION_NAME=$(grep -E 'versionName\s+"[^"]+"' "$ROOT_DIR/android/app/build.gradle" | sed -E 's/.*"([^"]+)".*/\1/' | head -n 1)
VERSION_NAME="${VERSION_NAME:-1.0.0}"

mkdir -p "$ROOT_DIR/release"

if [[ -f "$ROOT_DIR/android/keystore.properties" ]] || [[ -n "${ANDROID_KEYSTORE_PATH:-}" ]]; then
  AAB_DEST="$ROOT_DIR/release/hades-time-arena-v${VERSION_NAME}-release.aab"
  cp "$AAB_SRC" "$AAB_DEST"
  echo "==> Signed release AAB ready for Google Play: $AAB_DEST"
  if command -v jarsigner >/dev/null 2>&1; then
    jarsigner -verify "$AAB_DEST"
  fi
else
  AAB_DEST="$ROOT_DIR/release/hades-time-arena-v${VERSION_NAME}-unsigned.aab"
  cp "$AAB_SRC" "$AAB_DEST"
  echo "==> Unsigned release AAB built: $AAB_DEST"
  echo "    Google Play Console requires a signed .aab."
  echo "    Run 'npm run android:sign' or add android/keystore.properties and re-run 'npm run android:bundle'."
fi
