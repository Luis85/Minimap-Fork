# 144: Clickdummys öffnen sich in Remote Control

**What to build:** Eine HTML-Seite aus dem Projekt, etwa ein Clickdummy, lässt sich am Handy wie ein Bericht öffnen und bedienen.

**Type:** task

**Blocked by:** 143

**Status:** ready-for-agent

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A7

## Anlass

Die Entwürfe zu 231 und 232 lagen als Artefakt bei claude.ai. Dort hat der Nutzer am Handy keinen Zugriff, er konnte also nichts ansehen. Entwürfe zu 235 brauchen denselben Weg.

## Vorgaben

- Die Seite ist fremder Code. Sie läuft abgeschottet in einem eigenen Rahmen ohne den Ursprung der Handyseite und kommt nie an Zugang, Chats oder Speicher. Regeln aus `agent-driven-interactions/specs/sicherheit.md` übernehmen.
- Karte, Liste und Freigabe wie in 143. Den Schutz der Handyseite dafür nicht allgemein lockern, sondern nur für diesen Rahmen; ADR prüfen.

## Abnahmekriterien

- [ ] Ein Clickdummy unter `.scratch/*/prototype/` öffnet sich aus dem Chat und lässt sich mit Tippen und Tastatur bedienen.
  - Prüfung: standard · E2E
- [ ] Die Seite kann weder Zugang noch Speicher der Handyseite lesen, keine Anfrage an den Rechner oder ins Internet stellen und die Ansicht nicht wechseln.
  - Prüfung: critical · Test im Browser mit einer Seite, die alles davon versucht
- [ ] Der Rechner liefert nur die Datei aus, die der Agent veröffentlicht hat, in der Fassung von diesem Zeitpunkt. Ein Pfad vom Handy öffnet nichts.
  - Prüfung: critical · Unit-Test
- [ ] Der Rahmen von Minimap mit Titel und „Zurück“ bleibt immer sichtbar, sodass die Seite sich nicht als Minimap ausgeben kann.
  - Prüfung: critical · Komponententest
- [ ] Der Nutzer öffnet den Clickdummy zu 231 und 232 am iPhone und bestätigt oder ändert seine Wahl.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- 27.12.2026, Projektleitung: Folgt auf 143, vor dem Bau von 231, 232 und 235.
