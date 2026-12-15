---
stage: build
---

# 226: Keine doppelten Unit-Jobs, CI bricht früh ab

**What to build:** Der Job `unit` in `electron-e2e.yml` entfällt (Unit-Tests nur in `checks.yml`). Die Electron-Shards laufen mit `fail-fast: true`. `electron-stages`, `screenshots` und die Pakete hängen nur an den Shards der eigenen Plattform und laufen nach einem roten Shard nicht weiter (`!cancelled()` entfällt). Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidungen 2 und 3).

**Type:** task

**Blocked by:** 225

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `electron-e2e.yml` hat keinen Job, der Typprüfung oder `npm test` wiederholt; der Kopfkommentar stimmt.
- [ ] Die Shards stehen auf `fail-fast: true`; Windows-Folgejobs warten nicht auf macOS-Shards.
- [ ] Kein Folgejob startet nach einem roten Shard seiner Plattform.
- [ ] Die Pflicht-Checks (Branch-Schutz) sind geprüft: entfallene oder umbenannte Jobnamen sind dem Nutzer gemeldet.

## Comments
