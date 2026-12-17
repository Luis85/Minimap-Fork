# 15: Journal der Ereignisse mit Cursor

**What to build:** Jedes Ereignis kommt in ein Journal unter den Nutzerdaten. Clients lesen mit `events.since(cursor)` nach, was sie verpasst haben; die CLI liest die Datei auch ohne laufende App (Q33, Q34).

**Type:** task

**Blocked by:** 14

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md). Abschnitt 9.

## Abnahmekriterien

- [ ] Adapter `src/main/adapters/event-journal/`: JSON-Zeilen je Tag unter `userData/events/`, höchstens 7 Tage und 50 MB, Ältestes fällt zuerst weg. Das Anhängen ist haltbar: Eine halb geschriebene Zeile nach einem Absturz verdirbt das Journal nicht. Eine Konformitätssuite gilt für Adapter und Ersatzteil.
- [ ] Cursor `<startkennung>:<id>`. `events.since(cursor)` liefert die Ereignisse danach in Reihenfolge. Ein abgelaufener oder unbekannter Cursor liefert `reason: 'expired'`.
- [ ] Gegendruck: Je Verbindung eine begrenzte Warteschlange. Beim Überlauf trennt der Kern mit Grund `slow-consumer`; ein Test zeigt, dass der Client über den Cursor lückenlos nachliest.
- [ ] Format und Ort des Journals stehen in der Doku für die CLI (the-minimap-cli). Ein Lesetest liest eine Fixture-Datei ohne App.
- [ ] Unter Windows, macOS und Linux geprüft, mindestens in den Unit-Tests der Plattform-Jobs.

## Comments

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): Hinweise aus 14: Journal als zweiter `EventOutlet` in `createEvents` (src/main/page/event-sink.ts) – bekommt die Hülle geprüft und in Vergabe-Reihenfolge. `id` ist schon `<startkennung>:<nummer>` (`bootId`, Startzeit Basis 36) und taugt als Cursor; ADR 0027/Architektur §9 sagen `<startkennung>:<id>` – angleichen. Ersatz `recordingEvents` und Suite `tests/event-sink/conformance.ts` weiterverwenden. Katalog-Leser: `tests/support/event-catalog.ts` (für src nachbauen, falls nötig).
