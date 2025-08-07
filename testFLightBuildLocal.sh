#!/bin/bash
set -e

NO_BUILD=false
BUILD_DIR=".build"

# Zpracování argumentů
for arg in "$@"
do
  if [ "$arg" == "--no-build" ]; then
    NO_BUILD=true
  fi
done

# Check if terminal-notifier is installed
if ! command -v terminal-notifier &> /dev/null; then
  echo "📦 Installing terminal-notifier (requires Homebrew)..."
  brew install terminal-notifier
fi

# Create build dir if not exists
mkdir -p "$BUILD_DIR"

if [ "$NO_BUILD" = false ]; then
  # Start the build
  echo "🛠 Starting EAS build..."
  eas build --platform ios --profile prodLocal --local --output "$BUILD_DIR"
else
  echo "⏩ Skipping build step (--no-build provided)"
fi

# Find the latest IPA in the .build directory
echo "🔎 Searching for .ipa file in $BUILD_DIR..."
IPA_PATH=$(find "$BUILD_DIR" -name "*.ipa" -print0 | xargs -0 ls -1t | head -n 1)

if [ -z "$IPA_PATH" ]; then
  echo "❌ No IPA file found in $BUILD_DIR."
  terminal-notifier -title "EAS Build" -message "Build failed: no .ipa found in $BUILD_DIR"
  exit 1
fi

echo "📦 Found .ipa: $IPA_PATH"

if [ "$NO_BUILD" = false ]; then
  terminal-notifier -title "EAS Build" -message "✅ Build complete: $IPA_PATH"
else
  terminal-notifier -title "EAS Upload" -message "📦 Using existing IPA: $IPA_PATH"
fi

# Fastlane upload
echo "🚀 Uploading to TestFlight..."
fastlane pilot upload \
  --ipa "$IPA_PATH" \
  --api_key_path ./api_key.json

terminal-notifier -title "TestFlight Upload" -message "✅ Upload successful: version sent to TestFlight"
