# 322: Pull Request am Handy mergen

**What to build:** Ein freigegebener Pull Request lässt sich am Handy mit einer Bestätigung lokal übernehmen, ohne GitHub.

**Type:** task

**Blocked by:** 563

**Status:** needs-triage

**Anforderungen:** A4, A5, A6

Meldung: FB-117 · Verwandt: 316 („Fertig zum Übernehmen“), 320, 312 (veralteter lokaler Stand)

Plan: [Reviews und Mergen am Handy](../specs/reviews-und-mergen.md), vorher [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt.

**Nutzen:** Der letzte Schritt braucht keinen Rechner mehr.

## Befund

- Konzept K8, Entscheidung E7: eigenes, späteres Ticket. Es hebt den früheren Beschluss „Kein Merge vom Handy“ (`ausbau.md`, 5) nur für den Merge auf. Freigaben und Kommentare auf GitHub bleiben ausgeschlossen.
- Am Rechner übernimmt Minimap schon lokal, mit Squash oder Merge-Commit, nach erneuter Prüfung beider Commits (native-pull-requests/13).
- Pull Requests mit GitHub oder Azure DevOps, auch Entwürfe, stehen in 564.

## Abnahmekriterien

- [ ] Der Knopf heißt „Übernehmen“ und steht nur im geöffneten Pull Request. Er ist erst bedienbar, wenn genau dieser Stand freigegeben ist; sonst steht da, was fehlt.
  - Prüfung: critical · Komponententest je Fall
- [ ] Vor dem Merge steht da, was in welchen Branch geht und ob als Squash oder Merge-Commit, deutlich, wenn es nicht der Haupt-Branch ist. Erst die Bestätigung mergt.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Der Rechner prüft Recht des Geräts, beide Commits, Freigabe, Pflichtprüfungen, Konflikt und laufende Schreiber unmittelbar vorher noch einmal. Hat sich etwas geändert, mergt er nicht und sagt, was.
  - Prüfung: critical · Test am Hauptprozess je Fall
- [ ] Doppeltes Tippen oder ein Abriss der Verbindung mergt höchstens einmal, und der Ausgang ist danach klar.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Es geht in einem Projekt ohne Remote und ohne Internet. Nichts wird dabei gepusht, und das steht da.
  - Prüfung: critical · Test am Hauptprozess mit lokalem Repository
- [ ] Kein Agent und kein Autopilot kann diese Bestätigung geben, und ein Gerät nur mit dem Recht aus 563.
  - Prüfung: critical · Vertragstest je Aufrufer, unabhängige Sicherheitsprüfung
- [ ] Danach bleiben Tickets, Branch und Arbeitsordner, wie sie sind. Der Pull Request steht unter „Erledigt“.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Ein Konflikt ändert nichts am Ziel. Das Handy nennt die Dateien und bietet an, einen Chat dazu zu beginnen.
  - Prüfung: standard · Test am Hauptprozess, Komponententest
- [ ] App und Server ohne Fenster verhalten sich gleich.
  - Prüfung: critical · Paritätstest

## Comments

- 27.12.2026, Feedback: Die letzten beiden Kriterien habe ich ergänzt.
- 27.12.2026, Projektleitung: Angenommen, aber später und noch nicht freigegeben. Zuerst entscheidet der Nutzer, wie es bei einem Entwurf weitergeht; ich lege es ihm vor, wenn 320 steht.
- 27.12.2026, Feedback: An das erweiterte Konzept angepasst (FB-118): Der Knopf heißt „Übernehmen“. Die Rückfrage nennt weiter den genauen Ziel-Branch.
- 01.01.2027, Product Manager: Auf Auftrag des Nutzers auf den lokalen Merge umgestellt: GitHub ist ein Zusatz, keine Voraussetzung. Die Frage zum Entwurf ist nach 564 gewandert. 316 und 320 sind gebaut und stehen nicht mehr als Blocker da.
