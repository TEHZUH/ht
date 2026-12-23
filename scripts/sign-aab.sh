#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

KEYSTORE_PATH="${ANDROID_KEYSTORE_PATH:-$ROOT_DIR/upload-keystore.jks}"
KEY_ALIAS="${ANDROID_KEY_ALIAS:-hades-upload}"

VERSION_NAME=$(grep -E 'versionName\s+"[^"]+"' "$ROOT_DIR/android/app/build.gradle" | sed -E 's/.*"([^"]+)".*/\1/' | head -n 1)
VERSION_NAME="${VERSION_NAME:-1.0.0}"

UNSIGNED_AAB="${1:-$ROOT_DIR/release/hades-time-arena-v${VERSION_NAME}-unsigned.aab}"
SIGNED_AAB="$ROOT_DIR/release/hades-time-arena-v${VERSION_NAME}-signed.aab"

if [[ ! -f "$UNSIGNED_AAB" ]]; then
  FALLBACK_AAB="$ROOT_DIR/android/app/build/outputs/bundle/release/app-release.aab"
  if [[ -f "$FALLBACK_AAB" ]]; then
    UNSIGNED_AAB="$FALLBACK_AAB"
  else
    echo "ERROR: No .aab found. Run 'npm run android:bundle' first." >&2
    exit 1
  fi
fi

if ! command -v keytool >/dev/null 2>&1 || ! command -v jarsigner >/dev/null 2>&1; then
  echo "ERROR: JDK (keytool and jarsigner) must be on PATH to sign an .aab." >&2
  exit 1
fi

if [[ ! -f "$KEYSTORE_PATH" ]]; then
  echo "==> Creating new Google Play upload keystore at $KEYSTORE_PATH..."
  echo "    Keep this .jks file and its passwords backed up safely."
  keytool -genkey -v \
    -keystore "$KEYSTORE_PATH" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -alias "$KEY_ALIAS"
fi

mkdir -p "$ROOT_DIR/release"
cp "$UNSIGNED_AAB" "$SIGNED_AAB"

echo "==> Signing $SIGNED_AAB with alias '$KEY_ALIAS'..."
jarsigner -verbose \
  -sigalg SHA256withRSA \
  -digestalg SHA-256 \
  -keystore "$KEYSTORE_PATH" \
  "$SIGNED_AAB" \
  "$KEY_ALIAS"

echo "==> Verifying signature..."
jarsigner -verify -verbose -certs "$SIGNED_AAB" | tail -n 5
echo "==> Done! Upload this file to Google Play Console: $SIGNED_AAB"
