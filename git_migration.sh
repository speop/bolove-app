#!/bin/bash
set -e

# === Nastavení ===
NEW_REPO_NAME="bolove-app"
NEW_REPO_URL="https://github.com/speop/${NEW_REPO_NAME}.git"
BERGEN_REPO_PATH="/Users/davidbuchta/bolove-bergen"
OLD_CODENAME="Alesund"
NEW_CODENAME="Bergen"

# === 1. Přihlášení ke GitHub CLI ===
if ! gh auth status &>/dev/null; then
  echo "🔑 Není aktivní přihlášení k GitHubu. Spouštím login..."
  gh auth login --web
else
  echo "✅ GitHub CLI už je přihlášené."
fi

# === 2. Vytvoření nebo ověření existence nového repozitáře ===
if gh repo view "speop/${NEW_REPO_NAME}" &>/dev/null; then
  echo "✅ Repo ${NEW_REPO_NAME} už existuje."
else
  echo "📦 Repo ${NEW_REPO_NAME} neexistuje – vytvářím..."
  gh repo create "speop/${NEW_REPO_NAME}" --public --source=. --remote=origin --push
fi

# === 3. Commit a push lokálních změn ===
echo "💾 Commituju a pushuju lokální změny..."
git add -A
git commit -m "chore: save local changes before migration" || true
git push origin main || true

# === 4. Přidání build artefaktů do .gitignore ===
echo "🗑 Přidávám build artefakty do .gitignore..."
cat <<EOL >> .gitignore

# Build artifacts
*.apk
*.ipa
*.aab
*.keystore
EOL
git add .gitignore
git commit -m "chore: ignore build artifacts" || true

# === 5. Odstranění velkých souborů z historie ===
echo "🧹 Odstraňuji velké soubory z historie..."
if ! command -v git-filter-repo &>/dev/null; then
  echo "📦 Instalace git-filter-repo..."
  brew install git-filter-repo
fi
git filter-repo --force \
  --path-glob "*.apk" \
  --path-glob "*.ipa" \
  --path-glob "*.aab" \
  --path-glob "*.keystore" \
  --invert-paths

# Přidání remotu zpět (git filter-repo ho odstraní)
git remote add origin "${NEW_REPO_URL}"

# === 6. Tagování aktuální verze ===
echo "🏷 Taguju aktuální verzi..."
git checkout main
git branch -f v1
git tag -d "v1.1-${OLD_CODENAME}" 2>/dev/null || true
git tag -a "v1.1-${OLD_CODENAME}" -m "Verze 1.1 – Codename ${OLD_CODENAME}"
git push origin v1 --force
git push origin "v1.1-${OLD_CODENAME}" --force

# === 7. Merge s Bergen repozitářem ===
echo "🔀 Merguju ${BERGEN_REPO_PATH} do main..."
git remote remove bergen 2>/dev/null || true
git remote add bergen "${BERGEN_REPO_PATH}"
git fetch bergen

# Sloučení s preferencí našich souborů
git merge --allow-unrelated-histories bergen/main --strategy-option ours -m "Merge Bergen version (v2.x – ${NEW_CODENAME})"

# Přepíšeme README.md a .gitignore na naše verze
echo "📝 Aktualizuji README.md..."
cat <<EOL > README.md
# BoLOVE App

## Historie verzí

### v2.x – Codename ${NEW_CODENAME}
- Přepis z React Native do Flutteru
- Aplikace již není omezena pouze na UNITED Vsetín – lze použít pro libovolné akce
- Nové BE API: [https://api.bolove.app.boapps.cz](https://api.bolove.app.boapps.cz)

### v1.x – Codename ${OLD_CODENAME}
- Původní aplikace UNILOVE
- Backend: [https://unilove.xyz](https://unilove.xyz)
- Přechod na nový název: **BoLOVE**
EOL

git add README.md .gitignore
git commit -m "docs: update README and keep our .gitignore" || true

# === 8. Push finální změny ===
git push origin main --force

echo "🎉 Migrace dokončena!"
