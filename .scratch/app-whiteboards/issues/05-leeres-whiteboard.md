---
stage: build
---

# 05: Leeres Whiteboard anlegen und speichern

**What to build:** „Neues Whiteboard“ in der Titelzeile öffnet eine leere Fläche über die ganze App, die sich als `.canvas` speichern lässt.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Präsentations-Whiteboard](../specs/praesentation.md) · Entscheidungen 3, 6, 9

**Anforderungen:** A6, A7

## Abnahmekriterien

- [ ] Der Knopf öffnet eine leere Fläche unter der Titelzeile mit denselben Werkzeugen; ohne geöffneten Ordner fehlt er.
  - Prüfung: standard · Fläche füllt das Fenster · manual
- [ ] Beim ersten Speichern fragt ein Dialog nach dem Namen, danach schreibt Strg+S (Cmd+S) in dieselbe Datei unter `Whiteboards/`.
  - Prüfung: standard · Datei liegt im Ordner, auch wenn der Ordner vorher fehlte · manual
- [ ] Ein vorhandener Name überschreibt keine Datei.
  - Prüfung: critical · Vorhandene Datei unverändert, Meldung im Dialog · manual
- [ ] Scheitert das Speichern oder wurde die Datei von außen geändert, bleibt die Zeichnung offen und der Grund steht da.
  - Prüfung: critical · Nichts geht verloren · manual
- [ ] Schließen mit ungespeicherter Zeichnung fragt nach: Speichern, Verwerfen, Abbrechen. Das gilt auch beim Schließen des Fensters.
  - Prüfung: critical · Abbrechen behält alles · manual
- [ ] Die Datei öffnet sich in der Canvas-Ansicht mit ihren Notizen, und Speichern dort behält die Striche.
  - Prüfung: standard · `metadata.minimap.strokes` unverändert · manual

## Hinweise

- Vorlage: [Clickdummy](../prototype/praesentation/README.md)
- Format aus PR #79, Pfeile mit `tool: "arrow"`; gelesen wird mit Valibot.

## Comments

- 2026-12-23: gebaut in Welle 2 (0384a36c3, 31c15be6f, a406f1a5c, 41980097e, ac9bd440e), Prüfung am Ende.
