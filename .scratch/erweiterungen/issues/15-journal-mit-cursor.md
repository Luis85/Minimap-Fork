---
stage: build
---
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

2026-12-17 (Orchestrator): gebaut in Welle 15 (Lauf PR #49), Prüfung am Ende. Commits 90a331354, 152176e49, 1ec1b414d, 71d688590, 1081d48c9. Journal unter userData/events/ (JSONL je Tag, Teile ab 5 MB, 7 Tage/50 MB, halbe Zeile wird abgeschnitten, kein fsync), Cursor = Ereignis-id, `events.since` in Seiten zu 500 mit `more`, Gegendruck mit `events.ack` und `slow-consumer` (1000 unquittiert). check:fast: Vitest 15919 grün, 1 Zeitüberschreitung unter Last (WorkflowConfigDialog, einzeln grün); tsc, vue-tsc, oxlint einzeln grün; quality:change und fallow-Grenzen ohne Befund. Abweichungen: Fenster werden nicht getrennt (keine Rahmen-Verbindung); neue Grundlagen events.ack, CloseReason slow-consumer, FrameSession.closed, Connection.disconnect. Windows/macOS erst in der CI belegt.

2026-12-18 (Orchestrator, Nutzerentscheidung): Fenster sind von der begrenzten Warteschlange ausgenommen (Kriterium 3 gilt für trennbare Verbindungen: Erweiterungs-Host, später lokale Clients). Festgehalten in ADR 0027 und architektur.md §9.
