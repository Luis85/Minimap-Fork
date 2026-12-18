# 02: Übergang zwischen `AgentProvider` und `ProviderInstance` beenden

**What to build:** Entscheiden, wie der alte Port `AgentProvider` im Register `ProviderInstance` aufgeht und wo die Bereitschaft eines Anbieters an einer Stelle steht, und den Abbau als Folgetickets schneiden.

**Type:** grilling

**Status:** needs-triage

## Befund

- `src/main/ports/agent-provider.ts:101` (`AgentProvider`) und `src/main/ports/provider-instance.ts:31` (`ProviderInstance`) beschreiben denselben Anbieter zweimal; `ProviderInstance.authStatus` ist sogar als `AgentProvider['authStatus']` typisiert (`provider-instance.ts:33`).
- `src/main/app/provider-registry.ts:74` (`appProviders`) wickelt einen `AgentProvider` in eine Instanz, `provider-registry.ts:59` (`backgroundProvider`) wickelt sie wieder aus, damit Sessions und Inbox weiter den alten Port bekommen. 31 Dateien importieren `ports/agent-provider`, 6 `ports/provider-instance`.
- Bereitschaft steht dreifach: `claudeStatusKeeper` (`provider-registry.ts:201`), `providerStatusKeeper` mit Sonderfall für Claude (`src/main/claude-check/provider-status.ts:62`) und `availability` der Instanz (`provider-registry.ts:93`).
- Der Plan sieht den Abbau vor (`.scratch/agent-providers/specs/architektur.md:74`, Q102 „Übergangscode entfernen“), ein Ticket dafür fehlt.
- Warum es stört: Ein neuer Anbieter muss beide Formen kennen (Rezept `docs/howto/agent-provider.md` nennt beide Ports), und die Frage „ist Claude bereit?“ hat drei Antworten. PR #49 berührt die Verbraucher in `agent-inbox`; nach seinem Merge klären.

## Abnahmekriterien

- [ ] Ziel festgehalten: welcher Port bleibt, was aus `AgentSessions`, `AgentTurns` und `authStatus` wird, als Nachtrag zu ADR 0020 oder neues ADR.
  - Prüfung: standard · Entscheidung nennt jede der 31 Importstellen-Gruppen (sessions, agent-inbox, providers, ipc, adapters) · manual
- [ ] Festgehalten, wo die Bereitschaft eines Anbieters entsteht und was aus `claude-check` wird.
  - Prüfung: standard · eine Stelle benannt, Sonderfall `DEFAULT_PROVIDER_ID` aufgelöst · manual
- [ ] Abbau in Folgetickets je eine Session geschnitten, mit Reihenfolge.
  - Prüfung: standard · Tickets liegen in diesem Bereich mit `Blocked by` · manual

## Comments
