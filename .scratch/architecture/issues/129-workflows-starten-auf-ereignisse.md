# 129: Workflows starten und warten auf Ereignisse

**What to build:** Start- und Warteereignisse eines Workflows nennen ein Ereignis des Katalogs mit einem Filter `where` (124). Die Auslöser hören auf den Strom, statt bei jedem `tick` den Zustand abzufragen, und lesen Verpasstes über ihren Cursor nach. Die heutigen Arten `file`, `ticket`, `feature`, `git` und `completion` werden auf Ereignisse abgebildet.

**Type:** task

**Blocked by:** 124, 128, 131

**Status:** needs-triage

Plan: [Ereignisse je Erweiterung, Workflows und Git](../specs/ereignisse-workflows-git.md) (E2, Offen 2), workflows/20 (Auslöser), workflows Q43–45, Q71–72, `src/main/workflows/triggers/`, `src/shared/workflows/triggers.ts`.

## Entscheidungen

- Neue Art `{ kind: 'event', event: '<name>', where: { … } }` für Start und Warten. Die alten Arten bleiben als Kurzform im Modell und werden beim Lesen abgebildet:
  - `ticket`: `ticket.moved` oder `ticket.changed` mit `where.ticket`;
  - `feature`: `ticket.created` mit dem Präfix des Features;
  - `file`: `files.changed` mit dem Ordner der Datei, danach eine Prüfung des Stempels wie heute, weil `files.changed` nur Ordner kennt;
  - `git`: `git.head-moved`;
  - `completion`: `workflow.run-ended` mit `outcome: 'completed'`.
  So bleiben gespeicherte `.bpmn` gültig.
- Ein Ereignis weckt, die Prüfung entscheidet: Wo die Kurzform einen Zustand meint (Ticket `ready-for-agent`, Stempel der Datei), liest der Auslöser ihn nach dem Ereignis einmal. Kein `tick` fragt mehr ab; Zeitplan und Zeitgeber bleiben an der Uhr.
- Jede Aktivierung speichert ihren Cursor (`storage.ts`). Nach einem Neustart liest sie mit `events.since` nach. Bei `expired` vergleicht sie den Zustand einmal wie heute (Baseline) und fragt bei Zeitplänen nach Q72.
- Duplikate: Schlüssel ist die `id` des Ereignisses. Zyklen: `cycles.ts` nutzt `source`/`run` der Ereignisse. Ereignisse aus Aktionen eines Laufs (Commit durch workflows/19, Ticket über `writeTicket`) tragen ein optionales Feld `run`; eine Aktivierung startet nie auf ein Ereignis ihrer eigenen Herkunftskette.
- Auslöser auf `ext.<id>.*` gibt es nur, solange die Erweiterung läuft und vertraut ist (Q7). Sonst steht die Aktivierung als „braucht X“, wie eine Erweiterung (Q22).
- Unverändert: Nur lokal aktivierte, veröffentlichte Fassungen starten automatisch; Zuständigkeit (Q70) und Aussetzen bei externen Änderungen (Q71) gelten weiter.

## Abnahmekriterien

- [ ] Ein Workflow mit `kind: 'event'` startet einmal je passendem Ereignis. Ein nicht passendes `where` startet nichts.
  - Prüfung: standard · Unit-Test mit Fake-Strom · manual
- [ ] Gespeicherte Definitionen mit `file`, `ticket`, `feature`, `git` und `completion` laufen unverändert weiter; der Modelltest liest sie und bildet sie ab.
  - Prüfung: critical · Fixtures aller fünf Arten unter `fixtures/workflows/` starten wie vorher; der Mensch bestätigt einen echten Lauf · manual
- [ ] Der `tick` liest keinen Zustand mehr ab (kein `stat`, kein `git head` ohne vorheriges Ereignis); Zeitpläne laufen weiter.
  - Prüfung: review · Unit-Test mit zählendem Fake für Dateien und Git · manual
- [ ] Nach einem Neustart holt eine Aktivierung verpasste Ereignisse über den Cursor nach, jedes einmal. Bei `expired` vergleicht sie den Zustand einmal.
  - Prüfung: review · Unit-Test mit Fixture-Journal und abgelaufenem Cursor · manual
- [ ] Ein Lauf, der durch seinen eigenen Commit oder sein Ticket ein passendes Ereignis auslöst, startet sich nicht erneut.
  - Prüfung: review · Unit-Test über `cycles.ts` mit Feld `run` · manual
- [ ] Der Aufgabeninspektor bietet als Auslöser „Ereignis“ mit einer Auswahl aus `list_events` und Feldern für `where`. Texte kommen aus dem Katalog in Deutsch und Englisch.
  - Prüfung: standard · Komponententest; Live-Prüfung im Workflow-Modus · studio
- [ ] `docs/breaking-changes.md` und `docs/workflows.md` sind nachgezogen.
  - Prüfung: standard · Einträge vorhanden · manual

## Comments
