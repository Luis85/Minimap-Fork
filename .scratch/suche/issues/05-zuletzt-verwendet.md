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
