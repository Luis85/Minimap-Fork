# 115: MessagePort-Transport für den Erweiterungs-Host

**Früher:** `architecture/115`

**What to build:** Setzt `ConnectionIpc` mit `MessageChannelMain` unter `src/main/adapters/electron/` um, damit der Erweiterungs-Host aus erweiterungen/12 als Verbindung der Art `extension-host` mit dem Router spricht; die Berechtigung ist der Port selbst, ohne Listener und ohne Token.

**Type:** task

**Blocked by:** 114

**Status:** ready-for-agent

Plan: [Kern und Client](../specs/kern-und-client.md), [ADR 0024](../../../docs/adr/0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md).

## Abnahmekriterien

- [ ] Adapter unter `src/main/adapters/electron/`; der Zusammenbau gibt eine Seite des Kanalpaars nur an den `utilityProcess`, den er selbst startet.
- [ ] Endet der Prozess oder schließt der Port, endet die Verbindung und ihr Bereich (Test mit einem Prozess, der abstürzt).
- [ ] Beide Konformitätssuiten (Client und Server) laufen für den Adapter; die Clientseite im Host-Prozess nutzt `process.parentPort` nur im Einstieg (Lint `allowedCalls`).
- [ ] Zone `extension-host` in `.fallowrc.jsonc` (nur `shared`), falls erweiterungen/12 den Ordner noch nicht angelegt hat; sonst mit dessen Zone abgestimmt.
- [ ] `npm run check` und `npm run quality:change` ohne neuen Befund.

## Comments

Gehört vor erweiterungen/12 (PR #49): Dort sollte `**Blocked by:** architecture/115` stehen, sobald der PR in `main` ist. Risiko: Electron-Version und `MessagePortMain` in E2E; vorher im Spike erweiterungen/02 klären, wer den Host-Prozess startet.

2026-12-17 (Orchestrator): Triage durch den Nutzer: im Lauf von implement-feature für PR #49 (Bereich erweiterungen mit architecture/112–115).
