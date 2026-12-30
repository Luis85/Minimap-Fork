---
stage: verify
---

# 320: Pull Request: Menü „⋯“ an der Zeile und neu geordnete Übersicht

**What to build:** Jede Zeile im Backlog hat ein Menü mit den wichtigsten Aktionen. Der geöffnete Pull Request beginnt mit dem, was den Nutzer braucht, und zeigt den vollen Titel.

**Type:** task

**Blocked by:** 316, 317

**Status:** ready-for-agent

Meldung: FB-117 · Verwandt: 299 (Knopf „Zur Session“ entfällt), 214, 316, 317, 322

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Häufiges geht ohne Umweg, und der geöffnete Pull Request sagt zuerst, was zu tun ist.

## Befund

- Konzept K6 und K7. Die gleich bleibende Höhe des Kopfes aus 279 gilt damit nicht mehr.
- 299 nimmt den großen Knopf unten weg; dabei bleibt es.

## Abnahmekriterien

- [x] „⋯“ bietet: Chat öffnen oder beginnen, an den Autopiloten geben oder zurücknehmen, nach ganz oben, unterordnen, herauslösen, auf GitHub ansehen. Was gerade nicht geht, fehlt; in „Nach Aufbau“ fehlt alles zum Ordnen. „Übernehmen“ steht nicht darin.
  - Prüfung: standard · Komponententest je Fall
- [x] Ein Tipp auf die Zeile öffnet den Pull Request; das Menü öffnet nur über „⋯“.
  - Prüfung: standard · Komponententest
- [ ] Folge der Übersicht: was den Nutzer braucht mit passendem Knopf, Chats, übergeordneter und untergeordnete Pull Requests, Tickets, Beschreibung, Details mit CI und Git-Basis.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Der volle Titel ist im Kopf zu lesen, auch wenn er dadurch höher wird. Beim Nachladen springt nichts.
  - Prüfung: standard · Test im Browser · Nutzer
- [x] Führt „Fertig zum Übernehmen“ noch nicht zum Merge am Handy (322), öffnet der Knopf GitHub.
  - Prüfung: standard · Komponententest
- [x] Die übrigen Reiter bleiben, wie sie sind.
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Einträge zum Ordnen kommen erst mit 318.
- 27.12.2026, Projektleitung: Freigegeben für Etappe 3 (#387), gebaut nach 313 und Etappe 2.
- 27.12.2026, Projektleitung: Vorgezogen: Der Nutzer will das neue Backlog vor dem Chatbaum. Gebaut von der Umsetzung direkt in #372, nach 313 und 312; Etappe 2 ist keine Bedingung mehr.
- 27.12.2026, Feedback: **Nach der Freigabe geändert** (erweitertes Konzept, FB-118): nur Wörter, siehe 323.
- 27.12.2026, Projektleitung: Die Änderung nach FB-118 ist freigegeben.
- 28.12.2026, Umsetzung: Gebaut. Bild: `bilder/320-menue-und-offen.png` (390 px deutsch, 320 px englisch).
  - **Menü:** Chat, Autopilot, Ordnen, GitHub, in Gruppen und in derselben Form wie bei den Chats (im Clickdummy ein Blatt von unten). „Chat beginnen“ öffnet die Arbeit mit ihrem Eingabefeld, denn dort stehen Anbieter und Rechte.
  - **Übersicht:** Bis der Rechner die Chats nennt, gilt die Zuordnung aus der Liste; so rückt nichts nach. Über- und Untergeordnete kommen aus dem eigenen Baum.
  - **Konflikt:** Der Knopf legt einen Auftrag ins Eingabefeld und sendet nichts, wie bei roten Prüfungen.
  - **Am iPhone ansehen:** ob GitHub aus der App auf dem Startbildschirm in einem eigenen Blatt aufgeht. ESLint verbietet hier `target="_blank"`.
- 28.12.2026, Umsetzung: Grün auf `4d587bf2fd`, Lauf 52234781184. Die App läuft auf diesem Stand. Offen beim Nutzer am iPhone: die Folge der Übersicht und der volle Titel im Kopf.
