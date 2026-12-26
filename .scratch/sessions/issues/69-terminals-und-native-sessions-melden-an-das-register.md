---
stage: verify
---

# 69: Terminals und native Sessions melden an das Register

**What to build:** Jede Terminal-Session, jede Shell und jede native Session, die Minimap startet, hat genau einen Eintrag im Register, und die Oberfläche liest ihre Zeilen daraus.

**Type:** task

**Blocked by:** 68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 7, 75

**Anforderungen:** A8, A9

## Abnahmekriterien

- [x] Start und Ende jeder Session, die Minimap startet, erscheinen als Eintrag; ein Ende trägt einen Grund aus einer geschlossenen Menge.
  - Prüfung: standard · Test je Art mit Fakes der Backends · manual
  - Beleg: test · session-registration.test.ts prüft direkte PTY und Shell, session-register.test.ts native und Hintergrund-Sessions · 16bfacb70e
- [x] Lebenszyklus, Aktivität und Schreiber sind getrennte Felder. „Nicht feststellbar“ ist `unknown` oder `unreconciled`, nie „beendet“.
  - Prüfung: standard · Test: Abfrage des Anbieters scheitert, der Eintrag bleibt · manual
  - Beleg: test · session-register.test.ts prüft unbekannten Status nach Ende, fehlende Bestätigung und veraltete PTY-Meldungen · 16bfacb70e
- [x] Die Zeile `Session` der Oberfläche (`src/shared/session.ts`) entsteht aus dem Eintrag; die bestehenden E2E der Session-Liste laufen.
  - Prüfung: review · die betroffenen E2E-Journeys · manual
  - Beleg: test · Linux, Electron mit Ersatzanbietern, Jobs 02 und 03 vollständig bestanden (39 Fälle) · 47ff458740
- [x] Das Register greift nicht in ein Terminal ein: keine Eingabe, keine Änderung der Größe (A8).
  - Prüfung: critical · Test: kein Schreiben in die PTY durch das Register · manual
  - Beleg: test · session-registration.test.ts prüft leere Eingabe-, Größen- und Beendigungslisten an beiden PTYs · 16bfacb70e

## Comments
