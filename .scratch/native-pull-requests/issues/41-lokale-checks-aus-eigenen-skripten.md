# 41: Idee: Lokale Checks aus eigenen Skripten

**What to build:** Der Nutzer legt Skripte unter `.minimap/checks/` ab, und Minimap führt sie bei Ereignissen eines Pull Requests auf seinem Rechner aus und zeigt das Ergebnis bei den Checks.

Plan: [Pull Requests im Arbeitsstand](../spec.md)

**Type:** task

**Status:** needs-triage

## Gedanke des Nutzers (2026-12-29)

„Ich möchte bei den Checks eines PRs auch eine lokale pipeline anbieten. Der user soll in der lage sein eigene skripte als deterministische probe/verification auf seiner lokalen maschine laufen zu lassen. Dazu können in .minimap/checks scripts abgelegt werden die der check runner bei PR events triggern kann. Der User kann grundlegend für sein Projekt checks definieren und schreiben und als Check Definition zur lokalen Verifikation über node ausführen.“

## Was es schon gibt

- Pull Requests zeigen Checks der Plattform und lokale Prüfungen. Lokale entstehen heute nur aus veröffentlichten Workflows, die am Abnahmekriterium eines Tickets hängen ([11](11-checks.md), `src/main/pull-requests/checks.ts`). Einen Check für das ganze Projekt gibt es nicht.
- Ein Ergebnis gilt nur für den geprüften Commit; danach heißt es veraltet.
- Workflows führen Befehle und Skripte aus und starten bei Ereignissen eines Pull Requests ([workflows/71](../../workflows/issues/71-pull-request-ereignisse.md)).

## Skizze

- **Definition:** je Check ein Name, das Skript, die auslösenden Ereignisse, eine Zeitgrenze und ob er Pflicht ist.
- **Ergebnis:** Exit-Code 0 heißt bestanden, jeder andere gescheitert. Ausgabe, Dauer und Commit stehen beim Pull Request.
- **Start:** bei Ereignissen, von Hand und über die Agenten-API, damit ein Agent vor dem Push prüfen kann.

## Worauf es ankommt

- **Fremder Code:** Ein Skript läuft mit allen Rechten des Benutzerkontos, und ein Pull Request kann die Skripte oder den Code, den sie aufrufen, selbst ändern. Vorschlag: Ein Check läuft erst, wenn der Nutzer ihn auf diesem Rechner für genau diesen Inhalt freigibt, wie in [ADR 0056](../../../docs/adr/0056-werkzeuge-von-agenten-mit-code-aus-dem-projekt.md). Bei Pull Requests anderer startet nichts von selbst. Mit einer Abschottung ([agentenrechte](../../agentenrechte/spec.md)) ließe sich das lockern.
- **Verlässlich gleich:** Geprüft wird genau der Commit, in einem eigenen Worktree ohne lokale Änderungen. Sonst hängt das Ergebnis vom Zustand des Arbeitsordners ab.
- **Last:** Checks laufen nacheinander, mit Zeitgrenze und Abbruch. Ein neuer Commit beendet den Lauf zum alten.

## Offene Fragen

- Eigener Runner, oder ist ein Check ein kleiner Workflow mit einem Schritt? Vorschlag: vorhandene Ausführung nutzen, keinen zweiten Weg bauen.
- Woher kommt Node, wenn der Nutzer keines installiert hat? Minimap setzt es bisher nicht voraus.
- Sperrt ein gescheiterter Pflicht-Check das Übernehmen in Minimap, oder warnt er nur?
- Bleibt das Ergebnis lokal, oder erscheint es auf Wunsch auch als Status auf GitHub?

## Abnahmekriterien

- [ ] Die offenen Fragen und die Freigabe von Skripten sind mit dem Nutzer entschieden.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer
- [ ] Ein Clickdummy zeigt Definition, laufenden, bestandenen, gescheiterten und veralteten Check sowie die Freigabe eines geänderten Skripts.
  - Prüfung: review · Clickdummy · manual
- [ ] Daraus sind baubare Tickets geschnitten, abgeglichen mit 11 und den Workflows.
  - Prüfung: review · Durchsicht · manual

## Comments

- 2026-12-29 · Als Gedanke festgehalten und mit vorhandenen Tickets abgeglichen.
