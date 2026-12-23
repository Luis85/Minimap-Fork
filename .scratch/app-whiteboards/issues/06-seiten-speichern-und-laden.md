---
stage: build
---

# 06: Whiteboards der Seiten speichern und alle wieder laden

**What to build:** Das Whiteboard einer Seite lässt sich speichern und erscheint dort wieder; „Whiteboard öffnen“ lädt jedes gespeicherte.

**Type:** task

**Blocked by:** 05

**Status:** ready-for-agent

Plan: [Präsentations-Whiteboard](../specs/praesentation.md) · Entscheidungen 3, 4, 9

**Anforderungen:** A8, A9

## Abnahmekriterien

- [ ] „Speichern“ legt das Whiteboard einer Seite unter deren Namen ab; heißt schon eine andere Datei so, zählt der Name weiter.
  - Prüfung: critical · Keine fremde Datei überschrieben · manual
- [ ] Nach einem Neustart erscheint es beim Einschalten auf derselben Seite, mit Strichen, Pfeilen und Notizen.
  - Prüfung: standard · Gleicher Inhalt nach Neustart · manual
- [ ] „Whiteboard öffnen“ listet alle gespeicherten mit Suche; das einer Seite führt auf sie, ein leeres öffnet die leere Fläche.
  - Prüfung: standard · Auch mit 40 Dateien bedienbar · manual
- [ ] Gibt es die Seite nicht mehr, öffnet sich ihr Whiteboard auf leerer Fläche.
  - Prüfung: standard · Inhalt sichtbar, kein Fehler · manual
- [ ] Eine unlesbare oder fremde Datei stört die Liste nicht.
  - Prüfung: standard · Übrige Dateien bleiben ladbar · manual

## Hinweise

- Vorlage: [Clickdummy](../prototype/praesentation/README.md)
- Seitenschlüssel wie in `seite.ts` des Clickdummys, in `metadata.minimap.page`. Er muss Neustarts überstehen.

## Comments

- 2026-12-23: gebaut in Welle 3 (cbfee1d2e, a406f1a5c), Prüfung am Ende.
