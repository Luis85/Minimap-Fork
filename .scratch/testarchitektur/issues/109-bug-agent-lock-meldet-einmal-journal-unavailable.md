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
- 2026-12-26, Ursache gefunden und behoben: Am Ende eines Falls schreibt der Agent noch in sein Journal, während der Ordner des Tests schon gelöscht wird (`update` antwortet `missing`). Alle Fälle der Datei teilten sich ein `log`; kam die Meldung erst nach dem Zurücksetzen vor dem nächsten Fall, war dieser rot. Belegt mit Node 26 unter Last: in 6 von 12 Läufen meldete der erste Fall nach seinem Ende `journal-unavailable`. In der App wird der Ordner beim Beenden nicht gelöscht. Jeder Fall hat jetzt sein eigenes `log`; die Prüfung auf `log.error` bleibt. Auch rot in den Läufen 52013789555 und 52013787375 (`7190728d5b`).
