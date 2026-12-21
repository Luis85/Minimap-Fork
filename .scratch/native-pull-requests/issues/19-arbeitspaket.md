---
stage: build
---

# 19: Arbeitspaket und lokalen Draft verbinden

**What to build:** Das Speichern eines neuen Pakets legt einen unveröffentlichten Draft auf seinem Branch und in seinem Worktree an.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Das Speichern eines neuen Pakets legt einen unveröffentlichten Draft auf seinem Branch und in seinem Worktree an.
- [ ] Erweitern aktualisiert die Ticketauswahl ohne doppelten PR und ohne neue Autopilot-Freigaben.

## Comments

Grundlage sind die [Entscheidungen zum Inkrement](../specs/inkrement-planen.md).

Der lokale Integrationslauf `npm run check` scheiterte in `pr-automation.test.ts` mit `TS2345: Type 'string' is not assignable to type 'EntryPath'`. Die Testdaten verwenden jetzt `entryPath`. Die Typprüfung in `npm run check:fast` bestand danach.

[CI](https://github.com/MichaelKayos/Minimap/actions/runs/50841527292) meldete `1 boundary violation` für den Import der IPC-Route im Servicetest. Der Routentest liegt jetzt unter `tests/unit/main/ipc/routes/`.
