# 80: Einstellung „Knopf Schließen“

**What to build:** Eine Einstellung „Knopf Schließen: in den Tray / beenden“ auf der Seite Einstellungen, Vorgabe „in den Tray“; mit „beenden“ gilt das Verhalten von vor 79.

**Type:** task

**Blocked by:** 79

**Status:** ready-for-agent

Plan: [ADR 0024](../../../docs/adr/0024-schliessen-legt-das-fenster-in-den-tray.md).

## Abnahmekriterien

- [ ] Eintrag in `SETTINGS` (Rezept `docs/howto/gespeicherte-einstellung.md`), ungültig fällt auf „in den Tray“ zurück.
- [ ] Die Änderung gilt sofort, ohne Neustart; Texte de und en.
- [ ] E2E: mit „beenden“ beendet das letzte Fenster die App wie heute.

## Comments
