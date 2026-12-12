# 04: App-Menü und „Über Minimap“

**What to build:** Das App-Menü bekommt „Nach Updates suchen …“ und die Häkchen „Automatisch nach Updates suchen“ und „Vorabversionen einbeziehen“; „Über Minimap“ zeigt den Update-Zustand.

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

Bezug: [Spezifikation](../spec.md) Entscheidungen 5, 11, 13, 14; `src/main/menu/`, `src/shared/i18n/de/menu.ts`, `src/shared/i18n/de/dialogs.ts` (`about`).

## Abnahmekriterien

- [ ] „Nach Updates suchen …“ im App-Menü (macOS: Menü „Minimap“, Windows/Linux: Menü „Hilfe“ neben „Über Minimap“) startet eine Prüfung von Hand und meldet das Ergebnis als Wort: aktuell, Update verfügbar oder gescheitert mit Grund und „Erneut versuchen“.
- [ ] Die Häkchen „Automatisch nach Updates suchen“ und „Vorabversionen einbeziehen“ schalten die Werte in `settings.json` und wirken ohne Neustart.
- [ ] In einem lokalen Build sind die Einträge aus, und „Über Minimap“ zeigt „Updates: aus (lokaler Build)“; sonst den Zustand als Wort.
- [ ] Texte nur aus dem Katalog, Deutsch und Englisch.

## Comments
