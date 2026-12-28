---
stage: refine
---

# 98: Werkzeuge der Erweiterungs-Entwicklung wieder nehmen

**What to build:** Der Nutzer sieht, für welche Erweiterungen Sessions die Werkzeuge der Erweiterungs-Entwicklung haben, und kann jede Erteilung einzeln zurücknehmen. Heute lässt sich ein Eintrag in `extension-tools.json` nur erteilen.

**Type:** bug

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 133, 136

Gefunden bei der Prüfung von app-rahmen/143. Das Register kennt `grants` und `grant` (`src/main/ports/extension-profile.ts`), aber kein Zurücknehmen.

## Abnahmekriterien

- [ ] Der Abschnitt „Erweiterungs-Entwicklung“ der Einstellungen nennt je Erteilung Ordner und Erweiterung und hat „Entfernen“.
  - Prüfung: standard · Komponententest · manual
- [ ] Nach dem Entfernen bekommt eine laufende Session auf jede Frage `not-granted`, auch nach einem Neustart.
  - Prüfung: critical · Test des Gateways mit echten Dateien und Neustart · manual
- [ ] Lässt sich das Entfernen nicht speichern, gilt es trotzdem sofort und heißt „nicht gespeichert“, bis es nachgeholt ist.
  - Prüfung: critical · Test mit gescheitertem Schreiben · manual
- [ ] Entfernen kann nur der Mensch am Fenster.
  - Prüfung: critical · Test der Route je Art der Verbindung · manual

## Comments

- 2026-12-27: Angelegt nach dem Bericht der Leitung zu Paket 05.
