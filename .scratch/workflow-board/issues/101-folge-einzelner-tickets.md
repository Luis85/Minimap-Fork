# 101: Einzelne Tickets haben eine feste Folge

**What to build:** Der Nutzer bringt Tickets in eine Reihenfolge über alle Features hinweg. Sie gilt auf jedem Gerät, und der Autopilot nimmt immer das oberste baubare.

**Type:** task

**Status:** needs-triage

Plan: [Factories in Remote Control](../../remote-control/specs/factory-am-handy.md) · Verwandt: remote-control/314 (zeigt und ändert die Folge am Handy), remote-control/327, 60 (Folge von Epics und Features)

**Anforderungen:** A6, A10

Das ist der Teil von remote-control/314 ohne Oberfläche, damit Autopilot und Umsetzer ihn vor der Ansicht nutzen können. Heute ordnet `src/shared/autopilot/queue.ts` nach Epic, Feature und dann der kleinsten Ticketnummer.

Vor dem Bau klärt der Solution Architekt die Ablage: in `.minimap/workflow.json` neben der Folge der Features oder in einer eigenen Datei. Zu beachten sind Konflikte zwischen Branches und gut 3.200 Tickets. Den Anschluss an `src/main/autopilot/` mit Codex absprechen.

## Abnahmekriterien

- [ ] Geordnete Tickets kommen zuerst, in ihrer Folge; alle übrigen danach wie heute nach Epic, Feature und Nummer.
  - Prüfung: critical · Unit-Test
- [ ] Ist das oberste Ticket blockiert, ungeklärt oder schon in Arbeit, nimmt der Autopilot das nächste baubare. Die Folge bleibt dabei gleich.
  - Prüfung: critical · Unit-Test je Fall
- [ ] Die Folge lässt sich lesen und ändern wie die der Features, über Fenster und CLI gleich. Ein Agent darf sie lesen; ob er sie ändern darf, folgt der Regel für Features.
  - Prüfung: critical · Vertragstest je Aufrufer
- [ ] Ordnen zwei Geräte zugleich, geht nichts still verloren.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Erledigte, archivierte und gelöschte Tickets verschwinden aus der Folge, ohne die übrigen zu verschieben.
  - Prüfung: standard · Unit-Test
- [ ] Es geht in einem Ordner ohne Git-Repository.
  - Prüfung: standard · Test am Hauptprozess

## Comments
