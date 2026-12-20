# 02: Rechte eines Werkzeugs grillen

**What to build:** Grilling: Wer darf Werkzeuge anlegen und freigeben, wo liegen sie, welche Rechte darf ein Werkzeug angeben, und wie bleibt das wirksame Recht die Schnittmenge mit dem Aufrufer?

**Type:** grilling

**Blocked by:** 01

**Status:** ready-for-human — später, vor 03 und 04

[Spec](../spec.md) · ADR 0020 (Rechte der Agent-Inbox) · Draft-PRs #49, #75, #111 · [agent-harness/01](../../agent-harness/issues/01-harness-grundsaetze-grillen.md)

## Abnahmekriterien

- [ ] Entschieden ist, ob ein Agent ein Werkzeug selbst anlegen darf oder ob ein Mensch es freigibt, bevor andere Agenten es nutzen. Der Status jedes Werkzeugs steht als Wort da.
  - Prüfung: critical · Nutzer bestätigt · manual
- [ ] Entschieden ist der Ort: Nutzerdaten oder Repo. Liegt es im Repo, ist geklärt, wie es zum Grundsatz „Aus Projektdateien wird kein Code ausgeführt“ passt.
  - Prüfung: critical · Nutzer bestätigt · manual
- [ ] Geklärt ist der Umgang mit Skills, die ein Agent mit `allowed-tools` ins Repo schreibt (Experiment EXP-13 der Recherche).
  - Prüfung: review · Abschnitt in der Spec · manual

## Comments

- 2026-12-19, Eingabe aus dem Spike [01](01-spike-deklaratives-werkzeug.md): Der Nutzer hat entschieden, `--safe-mode` für native Sessions mit Werkzeugen aufzugeben (Rechte über `--settings` mit `permissions.allow`). Das ist gesetzt und nicht mehr Gegenstand dieses Grillings; Umsetzung und Sicherheitsprüfung stehen in [04](04-werkzeuge-in-nativen-sessions-ohne-safe-mode.md). Für die Fragen hier heißt das: Ein Werkzeug erreicht eine native Session ohne den Schutz von `--safe-mode`, die Schnittmenge der Rechte im Gateway trägt also mehr Last.
- 2026-12-20, Triage: `ready-for-human`, später, vor [03](03-werkzeugregister.md) und [04](04-werkzeuge-in-nativen-sessions-ohne-safe-mode.md). Das Grilling braucht den Nutzer; der Spike 01 ist geschlossen.
- 2026-12-20 · Bezug: agenten-zugriff (#280): Das Recht des Aufrufers ist seine Stufe aus ADR 0034 (Aus, Ansicht, Sehen, Steuern; Freigaben je Agent oder Client und Umgebung, `src/shared/agent-api/access.ts`). Die Schnittmenge rechnet damit, statt ein zweites Rechtemodell für Aufrufer einzuführen.
