---
stage: build
---
# 05: Zuletzt verwendet je Ordner

**What to build:** Die Suche zeigt ohne Eingabe die zuletzt verwendeten Elemente je Kategorie; die Liste wird je Ordner in den App-Daten geführt und zählt jedes Öffnen in der App.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q4, Q24, Q26.

## Abnahmekriterien

- [ ] Neue App-Daten-Datei für zuletzt verwendete Elemente je Ordner (Sessions, Tickets, Dateien, Chats, Aktionen), begrenzt.
- [ ] Jedes Öffnen in der App zählt, nicht nur über die Suche.
- [ ] Leerer Zustand: Schnellaktionen, dann je Kategorie fünf zuletzt verwendete. Auf der Startseite die zuletzt geöffneten Ordner.
- [ ] Gelöschte oder verschwundene Elemente fallen still heraus.
- [ ] Unit-Tests für Führen, Begrenzen und Laden; E2E: geöffnete Datei steht nach Neustart oben.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt (a67650d18); Prüfung am Ende des Laufs.
