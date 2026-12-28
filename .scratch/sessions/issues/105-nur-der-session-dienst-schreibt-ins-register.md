# 105: Nur der Session-Dienst schreibt ins Register

**What to build:** Ein Session-Dienst im Kern besitzt das Register. Terminals, native Sessions, Schreibrecht und Listen der Anbieter melden ihm, was sie sehen; niemand sonst ändert einen Eintrag.

**Type:** task

**Blocked by:** 79, 102, 103, always-on-agents/30

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 · Entscheidungen 368, 369, 381

**Anforderungen:** A9, A24, A25

Heute rufen sieben Dateien die Methoden des Registers selbst (Liste in 103). Dieses Ticket führt den Dienst ein und lenkt das Schreiben um, ohne eine Session anders zu starten. Der Dienst nimmt Meldungen an (gestartet, lebt, beendet, unklar, andere Kennung, Schreiber gewechselt) und entscheidet, was im Eintrag steht. Vorschlag für den Ort: `src/main/sessions/session-service.ts`, gebaut einmal in `src/main/app/phases/providers.ts`.

`nextAccess` bleibt der Schiedsrichter im Weg der Terminals (`src/main/sessions/CLAUDE.md`), `createSessionOwnership` vergibt weiter den Zaun, jetzt als Teil des Dienstes.

## Abnahmekriterien

- [ ] Außerhalb des Dienstes ändert niemand das Register: Die Liste der Schreiber aus 103 ist leer bis auf den Dienst. Andere Module bekommen nur `get`, `snapshot` und `subscribe`.
  - Prüfung: critical · Regeltest aus 103; Typecheck mit einer nur lesenden Sicht · manual
- [ ] Das Schreibrecht verhält sich wie vorher: höchstens ein Schreiber, steigender Zaun, gesperrt bei `unclear` und `unreconciled`, auch wenn der Schreiber vor dem Eintrag kommt (`pendingWriters`).
  - Prüfung: critical · `fixtures/session-access/cases.json` und die Tests von `ownership.ts` laufen unverändert · manual
- [ ] Zwei Meldungen zur selben Session in jeder Reihenfolge ergeben denselben Eintrag, etwa das Ende der PTY vor der Startbestätigung oder die Liste des Anbieters nach dem Ende.
  - Prüfung: critical · Test mit vertauschten Meldungen je Quelle · manual
- [ ] Stürzt der Kern mitten in einer Meldung ab, gilt nach dem Start der letzte gespeicherte Stand; was lebte, ist `unreconciled` oder `unclear`, nie frei.
  - Prüfung: critical · Test: Abbruch vor und nach dem Speichern, dann neu laden · manual
- [ ] Fenster, Handy, CLI und `sessions.watch` sehen dieselben Zustände in derselben Folge wie vorher. Die gespeicherte Form ändert sich nicht.
  - Prüfung: standard · Aufgenommene Folge vor und nach dem Umbau verglichen; betroffene E2E-Journeys · manual
- [ ] `docs/architecture.md` beschreibt den Dienst, seine Meldungen und wer sie schickt.
  - Prüfung: review · Dokument im Diff · manual

## Comments

- 2026-12-28, Leitung: In der Datei des Registers bleibt unter jedem Ordner eine Liste von Zeilen und `format: 1` (Grenzen in sessions/102). Eine ältere App ersetzte sonst den ganzen Ordner, sobald dort eine Session startet.
