# 02: Pakete mit Update-Feed bauen

**What to build:** Die Pakete bekommen Ziele, die sich aktualisieren lassen (Windows NSIS pro Benutzer, macOS `.zip`, Linux AppImage), die GitHub-Konfiguration für `electron-updater` und eine Kennung, die nur in Release-Builds den Updater einschaltet.

**Type:** task

**Blocked by:** release-workflow/01

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md) Entscheidungen 3, 10, 14, 15; [ADR 0020](../../../docs/adr/0020-selbst-aktualisieren-mit-electron-updater.md); `electron-builder.yml`, `scripts/package/`.

## Abnahmekriterien

- [ ] Windows baut einen NSIS-Installer pro Benutzer, One-Click, ohne Administratorrechte; macOS zusätzlich eine `.zip` (arm64, weiter ad hoc signiert); Linux weiter das AppImage. Keine `.deb`/`.rpm`.
- [ ] `electron-builder.yml` nennt GitHub (`MichaelKayos/Minimap`) als Provider; ein Build mit Veröffentlichung legt `latest.yml`, `latest-mac.yml`, `latest-linux.yml` und Blockmaps an.
- [ ] Eine Kennung beim Bauen schaltet den Updater ein; ohne sie (lokale `build:*`, `npm run install-app`, `npm run dev`) ist er aus.
- [ ] `check-win-package.mjs`, `check-mac-package.mjs` und `check-linux-package.mjs` prüfen die neuen Ziele und die Kennung.
- [ ] Die Doku zu Paketen und Installation (`README.md`, `docs/`) nennt die neuen Ziele.

## Comments
