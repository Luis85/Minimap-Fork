# 07: Native Sessions in der Erweiterungs-API bauen

**What to build:** `sessions.list` und `sessions.status` der Erweiterungs-API führen native Sessions (Claude und Codex) mit `status`, `title`, `kind`, `provider` und, für native Einträge, `lastRun`. Jede Kennung, die eine Erweiterung in `session.*` sieht, lässt sich damit nachschlagen.

**Type:** task

**Blocked by:** nichts (01–03 sind gebaut)

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q12–Q18. Grilling: [06](06-native-sessions-in-der-erweiterungs-api.md).

Stellen: Vertrag `src/shared/contract/extension-api.ts` (`SESSION_WORDS` :45, Anfrage `extension-api.sessions` :86–96, Antwort `{ sessions: [{ id, status, title? }] }` oder `not-open`); Route `src/main/ipc/routes/extension-api.ts:89–99` listet über `parts.sessions.environmentList`, das native Kennungen über `hiddenSessionIds` (`src/main/sessions/sessions.ts:131–134`) ausblendet; Client `src/shared/extension-api/client.ts:241–250` (`status` sucht in der Liste); Typen `src/shared/extension-api/api.ts:83–100` (`SessionInfo`); native Zusammenfassung `src/main/sessions/native-overview.ts:20–48` (Abbildung des Status :34); `lastRun` in `src/shared/sessions/native-session.ts:31–38`; Doku `docs/erweiterungs-api.md:43` (Zeile `sessions`, sagt heute, native fehlten), `docs/breaking-changes.md`, `docs/ereignisse.md`; Typenpaket `packages/extension-api/types` (neu schreiben mit `MINIMAP_API_TYPES=write npx vitest run --project lint tests/lint/typenpaket.test.ts`).

## Abnahmekriterien

- [ ] `sessions.list` führt native Sessions beider Anbieter, Claude und Codex, aus dem Register der nativen Sessions, der Umgebung zugeordnet nach derselben Regel wie `environment` in `session.*`. Eine Session einer anderen Umgebung fehlt.
  - Prüfung: critical · Unit-Test der Route mit je einer nativen Claude- und Codex-Session in zwei Umgebungen · manual
- [ ] `status` jedes nativen Eintrags nutzt die Wörter der App (`needs-you`, `free`, `running`, `ended`, bei unklarem Ende `unknown`); kein neues Wort in `SESSION_WORDS`.
  - Prüfung: standard · Unit-Test je Wort, gegen `native-overview.ts` · manual
- [ ] Jeder Eintrag, auch der einer CLI-Session, trägt `kind` (`cli` oder `native`) und `provider`; CLI-Einträge haben immer `provider: 'claude'`.
  - Prüfung: standard · Unit-Test der Route und Typtest von `SessionInfo` · manual
- [ ] Native Einträge tragen `title`. Archivierte native Sessions fehlen in der Liste.
  - Prüfung: standard · Unit-Test mit einer archivierten und einer offenen Session · manual
- [ ] Native Einträge tragen `lastRun: { result, reason? }` mit `result` aus `completed`, `interrupted`, `failed`, `unknown`; `reason` steht nur bei `failed` und ist das Wort aus `nativeReason` unverändert. Kein Text, keine Dauer, keine Zahl (ADR 0027). Eine Session ohne Lauf hat kein `lastRun`.
  - Prüfung: critical · Unit-Test je Ergebnis; Review: kein Inhalt in der Antwort · manual
- [ ] Sessions, die einer Erweiterung gehören (`pluginSessions`, etwa die Inbox), bleiben verborgen; es kommt kein neues Recht dazu.
  - Prüfung: standard · Unit-Test der Route mit einer Session der Erweiterung; Rechtetest unverändert grün · manual
- [ ] Eine native Claude-Kennung steht genau einmal in der Liste, als `kind: 'native'`, auch wenn `claude agents` sie zugleich als CLI-Session listet (Q11).
  - Prüfung: critical · Unit-Test mit einer Kennung in beiden Quellen · manual
- [ ] `client.sessions.status(id)` antwortet für eine native Kennung mit ihrem Status, nicht mit `unknown`; für eine unbekannte Kennung bleibt es `unknown`.
  - Prüfung: standard · Unit-Test des Clients · manual
- [ ] Der Weg läuft über den echten Router: Anfrage `extension-api.sessions` mit einer nativen Session im Register liefert den Eintrag samt `lastRun`.
  - Prüfung: standard · Rundlauf-Test über den echten Router (neben `events-round-trip.test.ts`) · manual
- [ ] Doku: `docs/erweiterungs-api.md` (Zeile `sessions`) sagt nicht mehr, native Sessions fehlten, und nennt die neuen Felder; `docs/breaking-changes.md` hat den Eintrag (additiv, Weg: keiner nötig); `docs/ereignisse.md`: Verweise auf „Grund nur in der App“ sind berichtigt; das Typenpaket ist neu geschrieben; der Text von `describe_api`, falls er Felder der Sitzungen nennt, ebenso.
  - Prüfung: standard · `typenpaket.test.ts` und die Doku-Tests grün; `grep` nach „nur in der App“ ohne Treffer in den genannten Dateien · manual
- [ ] Eine Journey, die `sessions.list` der Erweiterungs-API schon abdeckt, prüft auch einen nativen Eintrag; gibt es keine, entsteht kein neuer E2E-Fall (Q18).
  - Prüfung: review · Der Schreiber nennt unter `## Comments`, ob es eine solche Journey gibt · manual

## Comments
