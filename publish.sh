#!/bin/bash
set -e

# --- Barvy ---
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# --- Config ---
SECURITY_TOKEN_FILE="credentials/ios/AUTH_KEY_AltStore.p8"
OUTPUT_DIR="dist/ios"
PROCESS_THRESHOLD_HOURS=20
SSH_KEY="$HOME/.ssh/unilove_ssh.cert"
SERVER_USER="root"
SERVER_HOST="152.53.14.215"
SERVER_PATH="/${SERVER_USER}/app/dist/ios"
BASE_URL="https://unilove.xyz/app/dist/ios"

# --- Helpers ---
usage() {
    echo -e "${YELLOW}Použití:${NC} $0 --adp-id=<ADP_ID> [--skip-download]"
    exit 1
}

log_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
log_success() { echo -e "${GREEN}✅ $1${NC}"; }
log_warn() { echo -e "${YELLOW}⚠️  $1${NC}"; }
log_error() { echo -e "${RED}❌ $1${NC}"; }

# --- Parametry ---
SKIP_DOWNLOAD=false
for arg in "$@"; do
  case $arg in
    --adp-id=*) ADP_ID="${arg#*=}"; shift ;;
    --skip-download) SKIP_DOWNLOAD=true; shift ;;
    *) usage ;;
  esac
done

if [ -z "$ADP_ID" ]; then
  usage
fi

# --- Token ---
if [ ! -f "$SECURITY_TOKEN_FILE" ]; then
  log_error "Soubor s tokenem nenalezen: $SECURITY_TOKEN_FILE"
  exit 1
fi
SECURITY_TOKEN=$(tr -d '\n' < "$SECURITY_TOKEN_FILE")

# --- Stahování ---
if [ "$SKIP_DOWNLOAD" = false ]; then
  if [ -d "$OUTPUT_DIR" ]; then
    log_info "Mažu obsah adresáře: $OUTPUT_DIR"
    rm -rf "$OUTPUT_DIR"/*
  else
    log_info "Vytvářím adresář: $OUTPUT_DIR"
    mkdir -p "$OUTPUT_DIR"
  fi

  log_info "Kontroluji stav ADP ${ADP_ID}..."
  RESPONSE=$(curl -s -H "Authorization: Bearer $SECURITY_TOKEN" \
    "https://api.altstore.io/adps/$ADP_ID")

  STATUS=$(echo "$RESPONSE" | grep -o '"status":"[^"]*' | cut -d '"' -f4)
  UPDATED_AT=$(echo "$RESPONSE" | grep -o '"updatedAt":"[^"]*' | cut -d '"' -f4)
  log_info "Stav: ${STATUS}, naposledy aktualizováno: ${UPDATED_AT}"

  if [ "$STATUS" = "Processing" ]; then
    LAST_UPDATE_SECS=$(date -d "$UPDATED_AT" +%s)
    NOW_SECS=$(date +%s)
    DIFF_HOURS=$(( (NOW_SECS - LAST_UPDATE_SECS) / 3600 ))

    if [ "$DIFF_HOURS" -ge "$PROCESS_THRESHOLD_HOURS" ]; then
      log_warn "Stav je 'Processing' už ${DIFF_HOURS} hodin — spouštím reprocess..."
      curl -s -X POST \
        -H "Authorization: Bearer $SECURITY_TOKEN" \
        "https://api.altstore.io/adps/$ADP_ID/process" \
        -o /dev/null
      log_info "Reprocess požadavek odeslán."
      exit 0
    fi
  fi

  DOWNLOAD_URL=$(echo "$RESPONSE" | grep -o '"downloadURL":"[^"]*' | cut -d '"' -f4 | sed 's/\\//g')
  if [ -n "$DOWNLOAD_URL" ]; then
    log_info "Stahuji ADP z: $DOWNLOAD_URL"
    curl -L "$DOWNLOAD_URL" -o "$OUTPUT_DIR/MyApp.adp.zip"
    log_success "Staženo do $OUTPUT_DIR/MyApp.adp.zip"
  else
    log_warn "ADP zatím není připraveno ke stažení."
    exit 0
  fi

  log_info "Rozbaluji lokálně..."
  unzip -o "$OUTPUT_DIR/MyApp.adp.zip" -d "$OUTPUT_DIR" > /dev/null
  rm "$OUTPUT_DIR/MyApp.adp.zip"
  log_success "Rozbaleno do $OUTPUT_DIR"

  log_info "Uploaduji rozbalené soubory na server ${SERVER_USER}@${SERVER_HOST}..."
  ssh -i "$SSH_KEY" ${SERVER_USER}@${SERVER_HOST} "mkdir -p ${SERVER_PATH}"
  scp -i "$SSH_KEY" -r "$OUTPUT_DIR"/* ${SERVER_USER}@${SERVER_HOST}:${SERVER_PATH}/
  log_success "Deploy dokončen. Obsah je na ${SERVER_PATH}"
else
  log_info "Přeskakuji stahování, používám existující soubory v $OUTPUT_DIR"
fi

# --- Generování source.json ---
log_info "Generuji source.json z manifest.json..."
MANIFEST="$OUTPUT_DIR/manifest.json"

if [ ! -f "$MANIFEST" ]; then
  log_error "manifest.json nebyl nalezen v $OUTPUT_DIR"
  exit 1
fi

make_absolute_url() {
  local url="$1"
  if [ -z "$url" ] || [ "$url" = "null" ]; then
    echo ""
  elif [[ "$url" =~ ^https?:// ]]; then
    echo "$url"
  else
    echo "$BASE_URL/$url"
  fi
}

# Načteme data z manifestu
BUNDLE_ID=$(jq -r '.bundleId // empty' "$MANIFEST")
VERSION=$(jq -r '.shortVersionString // empty' "$MANIFEST")
BUILD=$(jq -r '.bundleVersion // empty' "$MANIFEST")
VARIANT=$(jq -r '.variants[0]' "$MANIFEST")
ASSET_PATH=$(echo "$VARIANT" | jq -r '.assetPath // empty')
IPA_URL=$(make_absolute_url "$ASSET_PATH")

# Velikost IPA v bajtech (Linux i macOS)
SIZE=0
LOCAL_IPA_FILE="$OUTPUT_DIR/$(basename "$ASSET_PATH")"
if [ -f "$LOCAL_IPA_FILE" ]; then
  if stat --version >/dev/null 2>&1; then
    SIZE=$(stat -c%s "$LOCAL_IPA_FILE")
  else
    SIZE=$(stat -f%z "$LOCAL_IPA_FILE")
  fi
elif [ -n "$IPA_URL" ]; then
  SIZE=$(curl -sI "$IPA_URL" | awk '/Content-Length/ {print $2}' | tr -d '\r')
  SIZE=${SIZE:-0}
fi

# Datum verze v ISO 8601 UTC
VERSION_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

# --- Statické doplňující údaje ---
SOURCE_NAME="BoApps Source"
SOURCE_IDENTIFIER="cz.boapps.source"
APP_NAME="UNILOVE"
DESCRIPTION="UNILOVE je doprovodná seznamovací aplikace..."
DEVELOPER="David Buchta"
ICON="https://unilove.xyz/app/dist/assets/icon.png"
SCREENSHOTS='[
  "https://unilove.xyz/app/dist/assets/screen1.png",
  "https://unilove.xyz/app/dist/assets/screen2.png"
]'
SCREENSHOTS_JSON=$(echo "$SCREENSHOTS" | jq '.')

# --- Vytvoření source.json ---
jq -n \
  --arg sourceName "$SOURCE_NAME" \
  --arg sourceIdentifier "$SOURCE_IDENTIFIER" \
  --arg sourceURL "${BASE_URL}/source.json" \
  --arg appName "$APP_NAME" \
  --arg bundleIdentifier "$BUNDLE_ID" \
  --arg marketplaceID "$ADP_ID" \
  --arg developerName "$DEVELOPER" \
  --arg localizedDescription "$DESCRIPTION" \
  --arg iconURL "$ICON" \
  --argjson screenshots "$SCREENSHOTS_JSON" \
  --arg version "$VERSION" \
  --arg buildVersion "$BUILD" \
  --arg date "$VERSION_DATE" \
  --argjson size "$SIZE" \
  --arg downloadURL "$IPA_URL" \
  --arg versionLocalizedDescription "První vydání." \
  '{
    name: $sourceName,
    identifier: $sourceIdentifier,
    sourceURL: $sourceURL,
    apps: [
      {
        name: $appName,
        bundleIdentifier: $bundleIdentifier,
        marketplaceID: $marketplaceID,
        developerName: $developerName,
        localizedDescription: $localizedDescription,
        iconURL: $iconURL,
        screenshots: $screenshots,
        versions: [
          {
            version: $version,
            buildVersion: $buildVersion,
            date: $date,
            size: $size,
            downloadURL: $downloadURL,
            localizedDescription: $versionLocalizedDescription
          }
        ]
      }
    ]
  }' > "$OUTPUT_DIR/source.json"

log_success "source.json vytvořen."

# --- Nahrání source.json na server ---
log_info "Nahrávám source.json na server..."
scp -i "$SSH_KEY" "$OUTPUT_DIR/source.json" ${SERVER_USER}@${SERVER_HOST}:${SERVER_PATH}/
log_success "source.json úspěšně nahrán na server."

log_info "URL pro AltStore PAL:"
echo -e "${BLUE}${BASE_URL}/source.json${NC}"
