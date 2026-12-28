---
stage: verify
---

# 325: Backlog: Ansicht „Features“

**What to build:** Neben „Arbeit“ gibt es im Backlog die Ansicht „Features“: Epics, darunter ihre Features, darunter deren offene Arbeit.

**Type:** task

**Blocked by:** 316, 317, 324

**Status:** ready-for-agent

Meldung: FB-118 · Verwandt: 314 (Lieferstand), 317 (gemeinsame Liste), 326, 327, #387, workflow-board/97

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Ansicht „Features“ (`prototype/backlog-konzept/features.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Man sieht, welches Feature wie weit ist und was als Nächstes kommt.

## Befund

- Punkte P1, P2 und P4, Entscheidungen F1 bis F6 und F8. Die Zuordnung zum Epic ist dieselbe wie am Rechner (`epic:` in der `spec.md`).
- Das Projekt hat 80 Bereiche und 10 Epics; ohne die beiden großen Pull Requests hatten am 27.12.2026 neun Features offene Arbeit.

## Abnahmekriterien

- [x] Ein Pill-Knopf wechselt zwischen „Arbeit“ und „Features“. Er ist der erste in der Reihe über der Liste; das Gerät merkt sich die Wahl.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Die Liste zeigt Epics, darunter Features, darunter offene Arbeit. „Übergreifend“ und danach „Ohne Epic“ stehen ganz unten. Sie nutzt die Komponente aus 317.
  - Prüfung: standard · Komponententest, review
- [x] Zuerst stehen nur aktive Features da: mit offener Arbeit, mit einem Chat oder Autopiloten daran, oder wenn etwas den Nutzer braucht. „n weitere anzeigen“ holt die übrigen, „Weniger anzeigen“ blendet sie aus.
  - Prüfung: critical · Unit-Test je Fall · Nutzer
- [x] Ein Epic ohne aktives Feature ist zuerst zugeklappt und nennt die Zahl seiner Features.
  - Prüfung: standard · Komponententest
- [x] Arbeit an zwei oder drei Features steht unter jedem. Ab vier steht sie nur unter „Übergreifend“ mit deren Zahl und macht sie nicht zu aktiven. Ohne Feature steht sie nur unter „Arbeit“.
  - Prüfung: critical · Unit-Test mit 0, 1, 3 und 4 Features
- [x] Ein Feature zeigt Name, „n in Arbeit“, offene Tickets und letzte Aktivität. Eine dritte Zeile gibt es nur bei Besonderem: braucht dich, sonst arbeitet ein Chat oder der Autopilot.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Zugeklapptes nennt, wie viel darunter den Nutzer braucht, auch „Übergreifend“.
  - Prüfung: standard · Komponententest
- [x] Ein Feature braucht den Nutzer, wenn eine Arbeit darin ihn braucht (316) oder ein Chat dazu ohne Pull Request auf Antwort oder Freigabe wartet. Wartende Tickets zählen nicht.
  - Prüfung: critical · Unit-Test
- [x] Der Schalter „Braucht dich“ zeigt nur diese Features, das am längsten Wartende zuerst, ohne Epics. Seine Zahl stimmt mit den markierten Zeilen überein.
  - Prüfung: critical · Komponententest
- [x] Vorgabe ist „Letzte Aktivität“. „Nach Aufbau“ und den Filter nach Stufe gibt es hier nicht. „Alles zuklappen“ hat hier seinen eigenen Stand.
  - Prüfung: standard · Komponententest
- [x] Arbeit sieht aus wie in ihrer eigenen Ansicht. Ein Tipp öffnet sie, „Zurück“ führt an die Stelle, von der man kam.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Der Hauptprozess wird durch das Zählen der Tickets nicht spürbar belastet (313).
  - Prüfung: critical · Messung

## Comments

- 27.12.2026, Feedback: Annahme zu „offenen Tickets“: Bis zur Regel aus workflow-board/97 gilt die Spalte am Board; `verify` und Abgeschlossenes sind nicht offen, passend zu 314.
- 27.12.2026, Feedback: Das letzte Kriterium habe ich ergänzt.
- 27.12.2026, Projektleitung: Freigegeben, nach 324.
- 28.12.2026, Umsetzung: Gebaut, wartet auf seinen Push nach 324. Bilder: `bilder/325-features.png`, `bilder/325-features-320.png` (Beispieldaten).
  - **Messung (313):** am echten Backlog mit 89 Features, außerhalb der App: das erste Lesen 1,2 s, jedes weitere rund 55 ms und 75 ms Rechenzeit, dabei höchstens 3 ms am Stück. Gelesen wird höchstens einmal je Minute und Projekt, und nur, solange ein Handy „Features“ zeigt. Die Zahl offener Tickets kann deshalb bis zu eine Minute alt sein.
  - **Welche Arbeit zu welchem Feature:** Es gelten die Features aus der Akte; nennt sie keine, die ihrer Tickets.
  - **Chats an einem Feature** erkennt die Liste an der Verknüpfung mit dem Feature, einem seiner Tickets oder der Idee. Ein Chat ohne Verknüpfung zählt bei keinem.
  - **Eingestellte Features** stehen nur da, solange an ihnen gearbeitet wird.
  - **Ein Tipp auf ein Feature** klappt es auf. Die geöffnete Ansicht kommt mit 326, „⋯“ mit 327.
- 28.12.2026, Umsetzung: Grün auf `0f605a6ca9` (Lauf 52274767967) und in der App. Die Messung zum letzten Kriterium steht oben, sie lief außerhalb der App. Offen: Blick des Nutzers am iPhone.
