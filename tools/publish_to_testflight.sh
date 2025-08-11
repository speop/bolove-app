#!/bin/bash
set -e

# --- Parse release channel ---
for arg in "$@"; do
  case $arg in
    --release-channel=*)
      RELEASE_CHANNEL="${arg#*=}"
      shift
      ;;
    *)
      ;;
  esac
done

if [ -z "$RELEASE_CHANNEL" ]; then
  echo "❌ Missing required parameter: --release-channel=<dev|stage|prod>"
  exit 1
fi

# --- Paths ---
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR/.."
BUILD_DIR="$PROJECT_ROOT/build"
PUBSPEC_FILE="$PROJECT_ROOT/pubspec.yaml"
INFO_PLIST="$PROJECT_ROOT/ios/Runner/Info.plist"
IPA_FILE=""

# --- 1) Set codename + encryption flag ---
echo "🛠 Setting codename for release channel: $RELEASE_CHANNEL"

# Read codename from pubspec.yaml
CODENAME=$(grep '^codename:' "$PUBSPEC_FILE" | awk '{print $2}' | tr -d '"')

case "$RELEASE_CHANNEL" in
  dev|stage)
    /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName UNILOVE ($CODENAME)" "$INFO_PLIST" 2>/dev/null \
      || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string UNILOVE ($CODENAME)" "$INFO_PLIST"
    ;;
  prod)
    /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName UNILOVE" "$INFO_PLIST" 2>/dev/null \
      || /usr/libexec/PlistBuddy -c "Add :CFBundleDisplayName string UNILOVE" "$INFO_PLIST"
    ;;
  *)
    echo "❌ Unknown release channel: $RELEASE_CHANNEL"
    exit 1
    ;;
esac

# Always set encryption flag
/usr/libexec/PlistBuddy -c "Set :ITSAppUsesNonExemptEncryption false" "$INFO_PLIST" 2>/dev/null \
  || /usr/libexec/PlistBuddy -c "Add :ITSAppUsesNonExemptEncryption bool false" "$INFO_PLIST"

echo "✅ Codename + encryption flag set."

# --- 2) Auto-increment build number in pubspec.yaml ---
if [ -f "$PUBSPEC_FILE" ]; then
  CURRENT_VERSION=$(grep '^version:' "$PUBSPEC_FILE" | awk '{print $2}')
  APP_VERSION=$(echo "$CURRENT_VERSION" | cut -d '+' -f 1)
  BUILD_NUMBER=$(echo "$CURRENT_VERSION" | cut -d '+' -f 2)

  if [[ -z "$BUILD_NUMBER" ]]; then
    BUILD_NUMBER=0
  fi

  NEW_BUILD_NUMBER=$((BUILD_NUMBER + 1))
  sed -i.bak "s/^version: .*/version: $APP_VERSION+$NEW_BUILD_NUMBER/" "$PUBSPEC_FILE"

  echo "🔢 Build number incremented: $BUILD_NUMBER → $NEW_BUILD_NUMBER"
else
  echo "❌ pubspec.yaml not found!"
  exit 1
fi

# --- 3) Build IPA ---
echo "🚀 Starting build for release channel: $RELEASE_CHANNEL"
flutter build ipa \
  --release \
  --dart-define=RELEASE_CHANNEL="$RELEASE_CHANNEL"

# --- 4) Find latest IPA ---
echo "🔍 Searching for IPA in: $BUILD_DIR"
IPA_FILE=$(find "$BUILD_DIR" -type f -name "*.ipa" -print | head -n 1)

if [ -z "$IPA_FILE" ]; then
  echo "❌ No IPA file found in $BUILD_DIR"
  exit 1
fi

echo "📦 Found IPA: $IPA_FILE"

# --- 5) Upload to TestFlight ---
echo "🚀 Uploading to TestFlight..."
fastlane pilot upload \
  --ipa "$IPA_FILE" \
  --api_key_path "$SCRIPT_DIR/creds/api_key.json"

echo "✅ Upload successful!"
