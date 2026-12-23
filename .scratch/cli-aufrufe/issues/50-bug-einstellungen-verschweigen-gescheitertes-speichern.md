---
stage: ready
---

# 50: Bug: Einstellungen verschweigen gescheitertes Speichern

**What to build:** Jedes gescheiterte Speichern oder Zurücksetzen in „Aufruf“ und „Prompt-Texte“ steht als Wort an seiner Stelle, und die Vorschau zeigt immer das gewählte Profil.

**Type:** bug

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/renderer/src/components/settings/ProviderCallProfiles.vue:76-88`, `ProviderCallSection.vue:37-45,84`: Ergebnis verworfen; `load()` vergleicht nur den Weg.
- `src/renderer/src/stores/prompt-texts.ts:62-73`, `src/renderer/src/components/workflow/PromptTextsTab.vue:42-72`: Ausnahme nicht abgefangen, doppeltes Laden.
- Vorhanden: `src/renderer/src/util/latest.ts`, `saved` in `src/renderer/src/stores/cli-calls.ts:27-30`.

## Abnahmekriterien

- [ ] Scheitert das Zurücksetzen einer Zeile, eines Profils, aller Profile oder eines Anbieters, steht „nicht gespeichert“ dort.
  - Prüfung: standard · Komponententest je Fall, vorher rot · manual
- [ ] Eine Ausnahme beim Speichern oder Zurücksetzen eines Prompttexts wird zu `unsaved`; der Entwurf bleibt.
  - Prüfung: standard · Store- und Komponententest, vorher rot · manual
- [ ] Eine späte Antwort für das vorige Profil ersetzt die Vorschau nicht.
  - Prüfung: standard · Komponententest mit verzögerter Antwort, vorher rot · manual
- [ ] Ein Helfer für „Ausnahme wird `unsaved`“; Speichern lädt die Texte einmal.
  - Prüfung: standard · Unit-Test · manual

## Comments
