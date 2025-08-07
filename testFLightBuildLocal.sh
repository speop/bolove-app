#!/bin/bash
set -e

# Výchozí hodnoty
NO_BUILD=false
BUILD_ONLY=false
BUILD_ENV="prod"
BUILD_TO_DEVICE=false
BUILD_DIR=".build"
IPA_FILENAME="unilove.ipa"
OUTPUT_PATH="$BUILD_DIR/$IPA_FILENAME"

# Zpracování argumentů
for arg in "$@"
do
  case "$arg" in
    --no-build)
      NO_BUILD=true
      ;;
    --build-only)
      BUILD_ONLY=true
      ;;
    --dev)
      BUILD_ENV="dev"
      ;;
    --prod)
      BUILD_ENV="prod"
      ;;
    --device)
      BUILD_ENV="dev"
      BUILD_TO_DEVICE=true
      ;;
  esac
done

# Výběr build profilu podle prostředí
if [ "$BUILD_ENV" == "dev" ]; then
  BUILD_PROFILE="devBuildLocal"
else
  BUILD_PROFILE="prodLocal"
fi

# Instalace terminal-notifier pokud chybí
if ! command -v terminal-notifier &> /dev/null; then
  echo "📦 Installing terminal-notifier (requires Homebrew)..."
  brew install terminal-notifier
fi

# Vyčisti a vytvoř build složku
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"

# Build krok
if [ "$NO_BUILD" = false ]; then
  echo "🛠 Starting EAS build with profile: $BUILD_PROFILE"
  eas build --platform ios --profile "$BUILD_PROFILE" --local --output "$OUTPUT_PATH"
else
  echo "⏩ Skipping build step (--no-build provided)"
fi

# Kontrola existujícího souboru IPA
if [ ! -f "$OUTPUT_PATH" ]; then
  echo "❌ No IPA file found at $OUTPUT_PATH"
  terminal-notifier -title "EAS Build" -message "Build failed: no .ipa found"
  exit 1
fi

echo "📦 Found .ipa: $OUTPUT_PATH"

if [ "$NO_BUILD" = false ]; then
  terminal-notifier -title "EAS Build" -message "✅ Build complete: $OUTPUT_PATH"
else
  terminal-notifier -title "EAS Upload" -message "📦 Using existing IPA: $OUTPUT_PATH"
fi

# 🚫 Přeskoč zbytek pokud je --build-only
if [ "$BUILD_ONLY" = true ]; then
  echo "⏭️ Skipping upload step (--build-only provided)"
  exit 0
fi

# 📲 Pokud byl zadán --device, instaluj na připojené zařízení
if [ "$BUILD_TO_DEVICE" = true ]; then
  echo "📲 Installing .ipa to connected iOS device..."

  # Zkontroluj ios-deploy
  if ! command -v ios-deploy &> /dev/null; then
    echo "🔧 Installing ios-deploy..."
    brew install ios-deploy
  fi

  # Nainstaluj appku
  ios-deploy --bundle "$OUTPUT_PATH" --justlaunch || {
    echo "❌ Installation via ios-deploy failed."
    terminal-notifier -title "Dev Install" -message "❌ Installation to device failed"
    exit 1
  }

  terminal-notifier -title "Dev Install" -message "✅ Installed .ipa to device successfully"
  echo "✅ App successfully installed to your device."
  exit 0
fi

# 🚀 Upload pomocí Fastlane
echo "🚀 Uploading to TestFlight..."
fastlane pilot upload \
  --ipa "$OUTPUT_PATH" \
  --api_key_path ./api_key.json

terminal-notifier -title "TestFlight Upload" -message "✅ Upload successful: version sent to TestFlight"
