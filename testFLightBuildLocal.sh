#!/bin/bash
set -e

# Check if terminal-notifier is installed
if ! command -v terminal-notifier &> /dev/null; then
  echo "📦 Installing terminal-notifier (requires Homebrew)..."
  brew install terminal-notifier
fi

# Start the build
echo "🛠 Starting EAS build..."
eas build --platform ios --profile prodLocal --local

# Find the latest IPA
echo "🔎 Searching for .ipa file..."
IPA_PATH=$(find . -name "*.ipa" -print0 | xargs -0 ls -1t | head -n 1)

if [ -z "$IPA_PATH" ]; then
  echo "❌ No IPA file found."
  terminal-notifier -title "EAS Build" -message "Build failed: no .ipa found"
  exit 1
fi

echo "📦 Found .ipa: $IPA_PATH"
terminal-notifier -title "EAS Build" -message "✅ Build complete: $IPA_PATH"

# Fastlane upload
echo "🚀 Uploading to TestFlight..."
fastlane pilot upload \
  --ipa "$IPA_PATH" \
  --api_key_path ./api_key.json

terminal-notifier -title "TestFlight Upload" -message "✅ Upload successful: version sent to TestFlight"

