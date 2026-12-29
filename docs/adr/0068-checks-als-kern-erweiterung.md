# Checks als Kern-Erweiterung über der Workflow Runtime

29. Dezember 2026 · [Lokale Checks](../../.scratch/checks/spec.md) · vom Nutzer angenommen am 29. Dezember 2026

## Ausgangslage

Ein Projekt soll eigene Prüfungen als YAML-Dateien beschreiben. Die Workflow Runtime führt sie aus, und Agenten bedienen sie wie ein Mensch (E1 bis E7 der Spec). Ein eigener Runner wäre ein zweiter Weg für Freigaben, Journal, Worktrees und Abbruch.

## Entscheidung

**Eine Kern-Erweiterung `checks`** besitzt Definitionen, Operationen (`checks.*`), Ereignisse und Ansichten. Die Runtime kennt das Wort Check nicht.

**Übersetzen statt ausführen.** Aus `run` wird ein Workflow mit einem Schritt `script` und `exitCode: 'output'`, aus `checks` einer mit Aufrufen (`call`) und einer Bedingung nach jedem. Ein durchgefallener Check beendet seine Gruppe.

**Beigetragene Definitionen.** Erweiterungen geben der Bibliothek der Workflows Definitionen über einen allgemeinen Beitrag, wie heute `autopilotTemplates`. Sie sind nur lesbar und tragen eine Kennung mit der Erweiterung als Vorsilbe (`checks:lint`). Ins Repository schreibt das nichts.

**Die Fassung ist der Inhalt.** Sie ist der Hash aus Definition und Skript, bei einer Gruppe dazu aus den Fassungen ihrer Checks. Freigegeben wird mit `workflows.grant` je Fassung. Ändert sich der Inhalt, ist es eine andere Fassung ohne Freigabe.

**Pflicht und Definition gelten aus dem Zielbranch,** ausgeführt wird der Commit des Pull Requests.

**Abschalten:** Die Erweiterung nennt keine Definitionen mehr, also startet nichts Neues. Ein laufender Schritt endet noch; ein Lauf, dessen nächster Aufruf fehlt, hält mit Grund. Das Journal behält alle Läufe mit ihrer Definition.

## Was die Runtime dafür lernt

Beides gilt für alle Workflows.

1. **Benanntes Ergebnis.** Ein aufgerufener Lauf gibt heute die Ausgaben aller erledigten Schritte zurück. Nennen zwei dasselbe Feld, ist sein Ausgang ungewiss (`monitor/children.ts`). Eine Gruppe in einer Gruppe bräuchte genau das. Ein Workflow kann darum künftig sagen, welcher Wert sein Ergebnis ist.
2. **Erwarteter Inhalt am Skriptschritt.** Zwischen Freigabe und Start kann sich das Skript ändern, und der Pull Request bringt vielleicht ein anderes mit. Der Schritt kann den Hash seines Skripts nennen, und die Runtime vergleicht ihn direkt vor dem Start im Arbeitsordner. Passt er nicht, beginnt nichts.

## Abgleich mit der Zielarchitektur

| Regel | Wie erfüllt |
|---|---|
| L2, A2 API zuerst | Jede Fähigkeit ist eine Operation `checks.*`, auch was nur das Fenster zeigt. |
| L3 Agent zuerst | Schema, Gründe und Stufe stehen am Eintrag. Läufe sind über `workflows.show-run` lesbar. |
| L4, A3 ein Tor | Fenster, CLI und MCP rufen dieselben Handler. |
| L5, A10 eine Plugin-API | Operationen und der allgemeine Beitrag, keine Sonderrechte am Kern. `pull-requests` liest `checks.results`. |
| A1 ohne Fenster | Skriptschritte und Aufrufe brauchen kein Fenster. |
| A23 nur der Mensch | Freigeben bleibt `workflows.grant`; ein Agent kann darum bitten. |

Eine Abweichung ist nicht nötig.

## Belegt

`tests/unit/main/workflows/monitor/contributed-definitions.test.ts`: Der Monitor findet, startet und verkettet Definitionen, die nur eine Bibliothek im Speicher nennt. Ein durchgefallenes Skript beendet die Gruppe vor dem nächsten Aufruf, und eine andere Fassung findet er nicht. Nicht belegt sind der Beitrag selbst, der Worktree des Pull Requests und eine Gruppe in einer Gruppe.

## Verworfen

- **Eigener Runner:** verdoppelt Freigaben, Journal und Abbruch und widerspricht E4.
- **Neue Schrittart `check`:** Die Runtime müsste Checks kennen.
- **Übersetzte Workflows als Dateien veröffentlichen:** Jede Änderung ergäbe eine weitere unveränderliche Datei im Repository.

## Folgen

- Die Freigabe deckt YAML-Datei und Skript ab, nicht, was das Skript aufruft. Bei Forks startet darum nichts von selbst.
- Die Laufzeiten kommen aus den Prüfpunkten des Journals; ein Halt durch Minimap zählt nicht mit.
- Freigeben kann der Nutzer auch am gekoppelten Handy, mit derselben Ansicht von Rechten und Änderungen und einer zweiten Bestätigung (Nutzer, 29.12.2026; checks/11). Agenten bitten nur darum.
