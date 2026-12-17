---
stage: build
---
# 114: Router über Rahmen, mit Konformitätssuite der Serverseite

**Früher:** `architecture/114`

**What to build:** Legt die Rahmen `hello`/`welcome`/`req`/`res`/`err`/`msg`/`evt` als Schemas in `src/shared/contract/frames.ts` fest und gibt dem Router eine zweite Naht `ConnectionIpc`, über die ein Adapter Verbindungen mit einem geordneten Strom anmeldet.

**Type:** task

**Blocked by:** 113

**Status:** ready-for-agent

Plan: [Kern und Client](../specs/kern-und-client.md), [ADR 0024](../../../docs/adr/0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md).

## Abnahmekriterien

- [ ] Rahmen als Valibot-Schemas; ein Rahmen, der nicht passt, schließt die Verbindung mit Grund aus geschlossener Menge. Vor `welcome` läuft keine Anfrage. `build` ungleich dem Kern: Verbindung abgelehnt.
- [ ] Clientseite: ein `Transport` über einen Strom von Rahmen in `src/shared/contract/`, ohne Node und Electron; er besteht `tests/unit/shared/contract/transport-conformance.ts`.
- [ ] Serverseite: neue Konformitätssuite für `ConnectionIpc` (Reihenfolge, Ereignis vor Antwort, markierte Fehler, unbekannter Kanal, Schließen beendet den Bereich).
- [ ] Rundlauf über `MessageChannel` von Node mit echtem Router und echtem `createApi`, `checkOutgoing` für jedes Ergebnis.
- [ ] Der Weg über `ipcMain` bleibt unverändert; die App hat noch keinen Client über Rahmen.

## Comments

Risiko: die Reihenfolge. Der Kern muss Ereignisse und Antworten in den Strom schreiben, in der Reihenfolge, in der sie entstehen; ein Puffer je Art bräche die Zusage aus `client.ts`. Die Suite prüft das ausdrücklich.

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).

2026-12-17 (Orchestrator): gebaut in Welle 7 (Lauf PR #49), Prüfung am Ende. Commits d2d6a852e, c2f7b7ebd, 8ba9fdd00, 6e6d47583, c25e8b9bd. check:fast: Vitest 9568 grün; tsc, vue-tsc, oxlint einzeln grün; quality:change und fallow-Grenzen ohne Befund. Entscheidungen: zweite Naht als `router.serve(ipc, …)` (compose.ts und ipcMain-Weg unverändert); über Rahmen kein `isAppFrame`, Berechtigung ist der Strom; Grund des Schließens an der Naht (`FrameStream.close(reason)`), kein `bye`-Rahmen; `build` gibt der Aufrufer vor (noch keine Build-Kennung im Kern); `token` gelesen, nicht geprüft (118). Abweichung: transport-conformance.ts mit asynchroner Fabrik und `vi.waitFor` beim Abmelden, Erwartungen gleich.
