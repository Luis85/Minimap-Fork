---
title: "Rechte und Werkzeuge der Agenten"
description: "In einem neuen Projekt darf ein Agent nichts. Rechte und Werkzeuge gibt ihm Minimap, je Projekt und für jeden Anbieter gleich."
epic: "agentic-development"
---

# Rechte und Werkzeuge der Agenten

Wer ein neues Projekt öffnet, soll wissen, was ein Agent dort darf: zuerst nichts. Werkzeuge und Rechte kommen von Minimap, nicht aus den Einstellungen des Anbieters. Minimap bringt Werkzeuge zum Lesen, Auflisten und Schreiben von Dateien mit, ein eigenes `bash` und auf Wunsch weitere wie Node.

**Stand am 29. Dezember 2026.** Wunsch und drei Entscheidungen vom Nutzer. Nichts gebaut. Zuerst kommen der Test ([01](issues/01-nur-mit-werkzeugen-von-minimap.md)) und die Recherche zur Abschottung ([02](issues/02-befehle-abschotten.md)). Der Rest folgt nach dem ersten öffentlichen Release und wird nach beiden Ergebnissen neu bewertet.

## Problem

- Was ein Agent darf, hängt heute am Anbieter und am gewählten Profil des Chats. Eine Vorgabe je Projekt gibt es nicht.
- Jeder Anbieter bringt eigene Werkzeuge mit eigenen Regeln mit. Ein Recht bedeutet darum nicht überall dasselbe.
- Ein erlaubter Befehl läuft mit allen Rechten des Benutzerkontos.

## Entscheidungen des Nutzers (2026-12-29)

- **R1 Vorgabe nichts:** In einem neuen Projekt hat ein Agent keine Rechte und keine Werkzeuge. Minimap verwaltet beides und stellt es bereit.
- **R2 Werkzeuge von Minimap:** Dateien lesen, auflisten und schreiben sowie `bash` gehören zur Grundausstattung. Weitere wie Node sind optional.
- **R3 Einstellungen der Anbieter:** Chats aus Minimap werden über ihre Startargumente begrenzt. In die Einstellungen der Anbieter schreibt Minimap zunächst nichts. Später kommt ein Schalter je Projekt dazu, mit Vorschau und Rücknahme ([11](issues/11-anbieter-ausserhalb-sperren.md)).
- **R4 `bash` und Abschottung:** Befehle ohne Rückfrage gibt es erst mit einer Abschottung durch das Betriebssystem. Bis dahin fragt jeder Befehl nach, und die Oberfläche sagt, dass er nicht begrenzt ist.
- **R5 Zeitpunkt:** Den Test bald, den Rest nach dem ersten öffentlichen Release.

## Vorschläge (noch nicht entschieden)

- **V1 Stufen:** Beim Öffnen eines Projekts wählt der Nutzer *Nichts*, *Nur lesen*, *Bearbeiten* oder *Bearbeiten und Befehle*. Einzelne Werkzeuge lassen sich danach genauer einstellen.
- **V2 Vorhandene Projekte:** Sie behalten ihr Verhalten, bis der Nutzer eine Stufe wählt.
- **V3 Ablage:** Die Rechte liegen auf dem Rechner des Nutzers, nicht im Repository. Sonst könnte ein geklontes Projekt sich selbst Rechte geben.
- **V4 Nur enger:** Profil, Agent und Autopilot dürfen die Stufe des Projekts enger fassen, nie weiter.

## Was es schon gibt

- Die Zielarchitektur verlangt, dass der Harness jeder Session Werkzeuge und Rechte gibt ([Zielarchitektur](../architecture/specs/zielarchitektur.md), A17, E25).
- Chats mit Claude Code starten ohne die Einstellungen des Nutzers und nur mit den genannten Werkzeugen (`--setting-sources ''`, `--restricted`, `--tools`; `src/shared/cli-calls/claude.ts`).
- Fünf Dateiwerkzeuge für Ollama: `read_file`, `list_dir`, `search`, `edit_file`, `write_file` ([ollama-integration](../ollama-integration/spec.md) G14, `src/main/local-agent/`).
- Der Server `minimap` erreicht Sessions mit einem Token je Session ([ADR 0047](../../docs/adr/0047-ein-server-minimap-fuer-agenten-api-und-interaktionen.md)).

## Grenzen

- **`bash` ist keine Grenze für sich.** Ein Wrapper kann fragen, protokollieren und abbrechen. Ein erlaubter Befehl wie `node skript.js` darf trotzdem alles, was das Benutzerkonto darf, auch an den Rechten der Dateiwerkzeuge vorbei.
- **Terminal-Sessions bleiben unberührt** (Zielarchitektur E26). Für sie gelten die Regeln des Anbieters, bis [11](issues/11-anbieter-ausserhalb-sperren.md) gebaut ist. Die Oberfläche sagt das dort, wo man die Rechte einstellt.

## Abgrenzung

- [agent-harness](../agent-harness/spec.md): Grundsätze und Laufzeit. Dieser Bereich legt fest, welche Werkzeuge und Rechte sie einer Session gibt.
- [agentenwerkzeuge](../agentenwerkzeuge/spec.md): Werkzeuge, die Agenten selbst schreiben. Hier geht es um die von Minimap mitgelieferten.
- [agenten-zugriff](../agenten-zugriff/spec.md): was Agenten von Minimap selbst sehen und steuern. Hier geht es um Dateien und Befehle des Projekts.
- [laufgrenzen](../laufgrenzen/spec.md): Zeit, Kosten und Isolation unbeaufsichtigter Läufe. Die Abschottung aus 08 und 09 soll dort mitgenutzt werden.

## Folgen für bestehende Regeln

- `PRODUCT.md` und [ADR 0028](../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md) sagen, dass Minimap die Einstellungen der Anbieter nicht ändert. Bis 11 bleibt das so; 11 braucht vorher ein eigenes ADR.
- [ADR 0056](../../docs/adr/0056-werkzeuge-von-agenten-mit-code-aus-dem-projekt.md) setzt kein `node` im PATH voraus. Das gilt weiter, auch wenn Node als optionales Werkzeug dazukommt.

## Reihenfolge

1. Test und Recherche: 01, 02
2. Rechte je Projekt: 03, 04
3. Dateiwerkzeuge für jeden Anbieter: 05, 06
4. `bash`, dann mit Abschottung: 07, 08, 09
5. Optionale Werkzeuge: 10
6. Agenten außerhalb von Minimap: 11

Noch nicht eingeplant: ganze Agenten in einer VM oder Sandbox ([12](issues/12-agenten-in-vm-oder-sandbox.md)).
