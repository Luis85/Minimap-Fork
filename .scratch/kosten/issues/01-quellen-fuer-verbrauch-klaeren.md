---
description: "Welche Quellen melden Tokens und Kosten einer Session, und woran lässt sich jede Antwort genau einmal zählen?"
---

# 01: Quellen für Verbrauch und Kosten klären

**What to build:** Klären, wo Claude Code Tokens und Kosten einer Session meldet, und wie sie sich ohne Doppelzählung lesen lassen. Daraus entstehen die Regeln für den Leser (02) und die Preistabelle (03).

**Type:** research

**Status:** needs-triage

## Abnahmekriterien

- [ ] Für das Transkript der Session, die Subagenten-Transkripte, `claude agents --json` und weitere Orte (etwa `~/.claude/`) ist festgehalten, welche Felder zu Verbrauch und Kosten sie haben. Belegt mit Ausschnitten aus Claude Code 2.1.x unter Windows. macOS und Linux sind vermerkt, wenn nicht geprüft.
- [ ] `costUSD`: Wo steht das Feld, in welchen Versionen, und ist es ein echter Betrag oder nur Text in einem Werkzeug-Ergebnis? Bei der Sichtung kam es in 141 Transkripten vor, ohne dass klar ist, wo.
- [ ] Die Zeile `cost-state` ist beschrieben: wann Claude Code sie schreibt (Ende, `/cost`, Fortsetzen, Verdichten), ob sie Subagenten enthält, ob `totalDuration` und `totalAPIDuration` nach Fortsetzen weiterzählen, ab welcher Version es sie gibt und was in Transkripten ohne sie fehlt (5 von 84 in diesem Repo).
- [ ] Provider, Modell und Effort sind beschrieben: welche Werte `api-request-route.provider` und `credential` annehmen (Anthropic, Bedrock, Vertex, API-Schlüssel, Anmeldung), wann `requestedModel` und `message.model` voneinander abweichen (Ersatzmodell) und welche Werte `effort` und `perTurnEffort` haben. Für Gemini-Sessions ist geklärt, ob und wo deren Dateien Tokens, Modell und Effort melden; gibt es keine, zeigt Minimap sie als „keine Verbrauchsdaten“.
- [ ] Der Schlüssel für die Doppelzählung ist geklärt: `message.id` je Antwort, auch über *Fortsetzen* (`--resume`, `--continue`) und kopierte Verläufe hinweg. Außerdem: Was bedeutet `usage.iterations`?
- [ ] Geklärt ist, ob der Verbrauch von Subagenten auch im Transkript der Session steht (dann würde er doppelt gezählt) oder nur in `subagents/`.
- [ ] Geklärt ist, wann Claude Code Transkripte löscht (`cleanupPeriodDays`) und wo Sessions aus Git-Worktrees liegen (vgl. `worktree-management/01`, früher `integrationen/06`).
- [ ] Die Antwort steht unter `## Answer` und in `research/verbrauch-quellen.md`. Die Tickets 02, 03 und 05 sind danach angepasst.

## Comments

- 2026-12-18: Vorbefund aus den Transkripten dieses Repos (Claude Code 2.1.345, Windows): `costUSD` steht in Zeilen `{"type":"cost-state"}` je Modell unter `modelUsage`, dazu `totalCostUSD`, `startTime`, `totalDuration`, `totalAPIDuration`, `totalAPIDurationWithoutRetries`, `totalToolDuration`, `totalLinesAdded`, `totalLinesRemoved`, `hasUnknownModelCost`. Mehrere Zeilen je Transkript, Werte steigen, `startTime` bleibt über Fortsetzen gleich. Beispiel: Laufzeit 54 h bei 4,5 Tagen zwischen erstem und letztem Zeitstempel. In `subagents/` gab es keine `cost-state`. Noch nicht als Antwort bestätigt.

- Ausgangspunkt ist die Recherche zur Anbindung an SDK und CLI in `.scratch/sessions/research/agent-sdk-integration.md` (Commit `704bf54`).
