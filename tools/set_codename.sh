#!/bin/bash
set -e

# Find project root relative to this script
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Determine flavor: from first argument or ENV variable
FLAVOR=${1:-$ENV}
if [ -z "$FLAVOR" ]; then
  echo "Usage: ./set_codename.sh <dev|stage|prod>"
  echo "Or set ENV variable: ENV=stage ./set_codename.sh"
  exit 1
fi

# Read codename from pubspec.yaml
CODENAME=$(grep '^codename:' "$PROJECT_ROOT/pubspec.yaml" | awk '{print $2}' | tr -d '"')

# File paths
INFO_PLIST="$PROJECT_ROOT/ios/Runner/Info.plist"
GRADLE_FILE="$PROJECT_ROOT/android/app/build.gradle"

case "$FLAVOR" in
  dev)
    echo "🔹 Setting codename ($CODENAME) for DEV build..."
    /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName UNILOVE ($CODENAME)" "$INFO_PLIST"
    [ -f "$GRADLE_FILE" ] && sed -i.bak "s/versionName \".*\"/versionName \"2.0.0 ($CODENAME)\"/g" "$GRADLE_FILE"
    ;;

  stage)
    echo "🔹 Setting codename ($CODENAME) for STAGE build..."
    /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName UNILOVE ($CODENAME)" "$INFO_PLIST"
    [ -f "$GRADLE_FILE" ] && sed -i.bak "s/versionName \".*\"/versionName \"2.0.0 ($CODENAME)\"/g" "$GRADLE_FILE"
    ;;

  prod)
    echo "🔹 Setting PROD build without codename..."
    /usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName UNILOVE" "$INFO_PLIST"
    [ -f "$GRADLE_FILE" ] && sed -i.bak "s/versionName \".*\"/versionName \"2.0.0\"/g" "$GRADLE_FILE"
    ;;

  *)
    echo "Unknown flavor: $FLAVOR"
    exit 1
    ;;
esac

echo "✅ Done!"
