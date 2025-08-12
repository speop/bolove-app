#!/bin/bash
set -e

USER_GIT="speop"
NEW_REPO_NAME="bolove-app"
BERGEN_REPO_PATH="/Users/davidbuchta/bolove-bergen"

# ==== Přihlášení k GitHubu ====
if ! gh auth status >/dev/null 2>&1; then
  echo "🔑 Přihlášení k GitHubu..."
  gh auth login
fi

# ==== Vytvoření repozitáře, pokud neexistuje ====
if ! gh repo view ${USER_GIT}/${NEW_REPO_NAME} >/dev/null 2>&1; then
  echo "📦 Repo ${NEW_REPO_NAME} neexistuje – vytvářím..."
  gh repo create ${USER_GIT}/${NEW_REPO_NAME} --private --confirm
else
  echo "✅ Repo ${NEW_REPO_NAME} už existuje."
fi

# ==== Nastavení originu ====
git remote set-url origin https://github.com/${USER_GIT}/${NEW_REPO_NAME}.git

# ==== Commit a push lokálních změn ====
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "💾 Commituju a pushuju lokální změny..."
  git add .
  git commit -m "chore: save local changes before migration"
  git push origin main
else
  echo "✅ Žádné necommitnuté změny."
fi

# ==== Branch v1 ====
if git show-ref --quiet refs/heads/v1; then
  echo "⚠️ Branch v1 už existuje – přeskakuji její vytvoření."
else
  git checkout -b v1
  git tag -a alesund-v1.1.0 -m "Codename Alesund – poslední React Native verze 1.1.0"
  git push origin v1
  git push origin alesund-v1.1.0
  git checkout main
fi

# ==== Přidání Bergen repozitáře ====
if git remote | grep -q bergen; then
  git remote remove bergen
fi
git remote add bergen "$BERGEN_REPO_PATH"
git fetch bergen

# ==== Merge Bergen → main ====
git merge --allow-unrelated-histories bergen/main -m "Merge Bergen branch (v2.x, Flutter rewrite)"

# ==== Update README ====
cat > README.md <<'EOF'
# Bolove App

## Přehled verzí
- **v1.x – Codename Alesund**
  Poslední verze v React Native, určená primárně pro UNITED Vsetín.
- **v2.x – Codename Bergen**
  Kompletní přepis do Flutteru, rozšíření pro libovolně definované akce.

---

## Novinky ve verzi 2.x (Codename Bergen)
- **Přepis do Flutteru** – lepší výkon, multiplatformní rozšíření.
- **Flexibilita akcí** – aplikace už není vázaná jen na UNITED Vsetín, ale lze ji použít pro libovolné eventy/akce.
- **Nové backend API** – komunikace probíhá přes
  `https://api.bolove.app.boapps.cz`
  (původní adresa `https://unilove.xyz` je již zastaralá).
- **Přejmenování projektu** – aplikace změnila název z **UNILOVE** na **BoLOVE**.
- **Modernizované UI/UX** – přepracovaný design pro lepší použitelnost.

---

## Historie
- `alesund-v1.1.0` – Poslední RN verze
- `bergen-v2.0.0` – První Flutter verze
EOF

git add README.md
git commit -m "docs: update README for Bergen release (v2.x Flutter rewrite, rename from UNILOVE to BoLOVE)"

# ==== Tag pro Bergen verzi ====
git tag -a bergen-v2.0.0 -m "Codename Bergen – Flutter rewrite, rename from UNILOVE to BoLOVE"

# ==== Push vše ====
git push origin main
git push origin bergen-v2.0.0

# ==== Úklid remotu Bergen ====
git remote remove bergen

echo "✅ Migrace dokončena."
