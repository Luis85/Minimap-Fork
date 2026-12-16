---
stage: build
---
# 80: Einstellung „Knopf Schließen“

**What to build:** Eine Einstellung „Knopf Schließen: in den Tray / beenden“ auf der Seite Einstellungen, Vorgabe „in den Tray“; mit „beenden“ gilt das Verhalten von vor 79.

**Type:** task

**Blocked by:** 79

**Status:** ready-for-agent

Plan: [ADR 0025](../../../docs/adr/0025-schliessen-legt-das-fenster-in-den-tray.md).

## Abnahmekriterien

- [ ] Eintrag in `SETTINGS` (Rezept `docs/howto/gespeicherte-einstellung.md`), ungültig fällt auf „in den Tray“ zurück.
- [ ] Die Änderung gilt sofort, ohne Neustart; Texte de und en.
- [ ] E2E: mit „beenden“ beendet das letzte Fenster die App wie heute.

## Comments

2026-12-16: Gebaut in Welle 3, Prüfung am Ende (Commit c2b2e2d20, Schreiber sonnet). check:fast gegen origin/main auf diesem Stand grün (12080 bestanden). Einstellung `closeButton` (`tray`|`quit`, Vorgabe `tray`) in „Allgemein“; `closeBehavior.hidesOnClose` = Tray vorhanden und `closeButton === 'tray'`, bei jedem Schließen gelesen. E2E `tests/e2e/fake/73-schliessen-beenden.e2e.mjs` geschrieben, läuft am Ende (wartet über `restartApp({ afterCrash: true })` auf das Prozessende, die Wartemeldung spricht von Absturz).
