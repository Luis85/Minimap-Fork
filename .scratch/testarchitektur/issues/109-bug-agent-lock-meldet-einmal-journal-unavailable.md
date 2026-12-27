# 109: Bug: `agent-lock.real-git` meldet beim gewöhnlichen Öffnen einmal `journal-unavailable`

**What to build:** Der Fall „nennt beim gewöhnlichen Öffnen nie eine Sperre“ in `tests/unit/main/app/agent-lock.real-git.test.ts` besteht zuverlässig, und das Journal eines Agenten meldet keinen Ausfall, wenn nichts ausgefallen ist.

**Type:** bug

**Blocked by:** –

**Status:** needs-triage

Der Fall war in der CI einmal rot (Linux, Node 26): `log.error` bekam `agents.journal` mit `journal-unavailable`. Ein Zugriff auf das Journal des Agenten ging also einen Moment lang nicht; der Agent versucht es danach von selbst erneut. Welcher Zugriff und warum, sagt das Protokoll nicht: `openAgentJournal` (`src/main/agents/journal.ts`) fasst jeden vorübergehenden Grund zu `journal-unavailable` oder `failed` zusammen.

## Abnahmekriterien

- [ ] Die Ursache steht im Ticket: Welcher Zugriff scheiterte, mit welchem Grund, und kann das in der App vorkommen.
  - Prüfung: standard · Kommentar mit Beleg · manual
- [ ] Der Fall besteht 50-mal hintereinander unter Last, ohne dass die Prüfung auf `log.error` entfällt.
  - Prüfung: standard · wiederholter Lauf der Datei · manual

## Comments

- 2026-12-26: Rot im Fork `Luis85/Minimap-Fork`, Lauf 51994270669, Job 160762087421, Commit `a729cfc068`. Im zweiten Lauf auf demselben Commit (51994268420) grün, auch unter Node 26. Lokal mit sechs belegten Kernen 14-mal grün, also nicht nachgestellt.
