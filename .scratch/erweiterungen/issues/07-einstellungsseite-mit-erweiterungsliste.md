---
stage: build
---
# 07: Einstellungsseite der App mit Liste der Erweiterungen

**What to build:** Baut die app-weite Einstellungsseite nach dem Clickdummy, mit der Liste der Erweiterungen, Ein/Aus für optionale Kern-Erweiterungen ohne Neustart und den Einstellungen jeder Erweiterung aus ihrem Schema.

**Type:** task

**Blocked by:** 03, 06

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Ein/Aus schaltet eine optionale Kern-Erweiterung ohne Neustart ab und an; der Zustand bleibt über einen Neustart erhalten.
- [ ] Status je Erweiterung als Wort aus dem Katalog, de und en.
- [ ] Einstellungen aus dem Schema einer Erweiterung werden angezeigt, geprüft und gespeichert: app-weit in den Nutzerdaten, je Ordner unter `.minimap/` (Q18); ungültige Werte fallen auf Vorgaben zurück.
- [ ] Tastatur: Seite vollständig bedienbar, Fokus und Esc wie die anderen Seiten; E2E deckt Abschalten und Wiedereinschalten ab.

## Comments

2026-12-17 (Orchestrator): Clickdummy 06 abgenommen (Entscheidungen dort). Entwürfe `SettingsExtensions.vue`, `ExtensionRow.vue`, `ExtensionSettingsFields.vue`, `extension-view.ts`, `texte.ts` unter `.scratch/erweiterungen/prototype/einstellungen/` ziehen unverändert nach `src/`; Gruppe am Ende mit Eintrag in `SETTINGS_GROUPS`; Summenzeile bei Fehlern.

2026-12-17 (Orchestrator): gebaut in Welle 9 (Lauf PR #49), Prüfung am Ende. Commits 97b38dc73, ab3f5248d, bd603c04c, 777f527db, 3048ef066, 245d6aac9, aab0ce610. check:fast: Vitest 9655 grün; tsc, vue-tsc, oxlint einzeln grün; ESLint geänderte Dateien 0; Lint-Tests gezielt 198; quality:change und fallow-Grenzen ohne Befund. Screenshots /tmp/…/shots-07/ ohne optische Abweichung zum Clickdummy. Entscheidungen: Schalter als Einstellung `disabledPlugins` (keine neuen Vertragseinträge); Zustand `off` in `switchedOrder`; Entwürfe als Umbenennung nach src/ gezogen, kleine Umbauten für Lint (stateWord, ExtensionDeveloper.vue). Geänderte Erwartungen: Tests der Gruppen-Reihenfolge kennen `extensions`, Vorgaben `disabledPlugins: []`. **Offen:** Einstellungen je Ordner unter `.minimap/` (Q18) – Form in der API geht an Ticket 09; E2E-Journey `16-minimap-einstellen/erweiterung-abschalten` geschrieben, läuft in der Prüfung am Ende.
