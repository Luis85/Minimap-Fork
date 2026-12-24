---
stage: verify
---

# 61: Ollama als Anbieter der Inbox

**What to build:** Ein Agent mit einem lokalen Modell nimmt Aufträge der Inbox an und kann mit Minimaps eigenen Werkzeugen dasselbe wie einer mit Claude Code, mit demselben Schutz je Profil.

**Type:** task

**Blocked by:** 17

**Status:** ready-for-agent

Tabelle „Gleichstand der Anbieter in der Inbox“ in [17](17-codex-als-zweiter-provider.md) · `src/main/adapters/ollama/` · `src/main/local-agent/` (`folderTools`, `ownTools`) · `docs/howto/agent-provider.md`, Schritt 9 · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

Die Schleife für lokale Modelle und die Werkzeuge gibt es im Chat. Es fehlen das Modul `turns`, der Anbieter im Profil und Schreiben ohne Rückfrage, das trotzdem im Ordner bleibt.

## Abnahmekriterien

- [x] Im Profil lässt sich Ollama mit einem seiner Modelle wählen. Fehlt Ollama oder das Modell, nennen Profil und Zustelldetails den Grund.
  - Beleg: test · `InboxOllama.test.ts`: nur Modelle mit Werkzeugen zur Wahl, fehlendes Ollama als Wort · 105ed8e26
  - Beleg: test · `agent-turns.test.ts` (Ollama): „Modell fehlt“, „Modell ohne Werkzeuge“, „Offline“ als Gründe des Turns · 105ed8e26
- [x] „nur lesen“ hat genau `folderTools` (lesen, auflisten, finden, suchen, Bilder), „bearbeiten“ dazu die Schreibwerkzeuge im Ordner ohne Rückfrage, beide ohne Shell.
  - Beleg: test · `agent-turns.test.ts` (Ollama): Schreiben im Ordner ohne Rückfrage, nicht in read-only, keine Shell · 105ed8e26
- [x] „eigene Einstellungen“ gibt es für Ollama nicht (ersetzt „hat dazu nur, was der Nutzer für Ollama freigegeben hat“, Entscheidung unter Comments).
  - Beleg: test · `provider-profiles.test.ts`: ein Turn mit `full` beginnt nicht (`value-invalid`) · 105ed8e26
- [x] Ein Pfad außerhalb oder ein Werkzeug, das eine Freigabe braucht, endet als `permission-required`.
  - Beleg: test · `agent-turns.test.ts` (Ollama): außerhalb, `.git`, `.claude`, `.mcp.json` und Schreiben in read-only · 105ed8e26
- [x] Die Antwort ist eine gültige Entscheidung des Turns; sonst `invalid-result`.
  - Beleg: test · `agent-turns.test.ts` (Ollama): Prosa führt zu einer Nachfrage in fester Form; `provider-contract.test.ts`: ungültig endet als `invalid-result` · 105ed8e26
- [x] Session fortsetzen, Neuaufbau, Abbruch, Fristen und Neustart: Ollama steht in `tests/fakes/provider-turns.ts`; `provider-contract.test.ts`, `provider-profiles.test.ts` und `delivery-crash.test.ts` laufen mit seinem echten Adapter.
  - Beleg: test · `provider-contract.test.ts`, `provider-profiles.test.ts`, `delivery-crash.test.ts`, `delivery-bundle-contract.test.ts`, `dispatch-bundles.test.ts` mit `ollama` · 105ed8e26
- [x] Die Werkzeuge der Inbox (Version 2) laufen mit Ollama.
  - Beleg: test · `agent-turns.test.ts` (Ollama): vier Werkzeuge, Beleg des Turns nur in der Umgebung des Programms · 105ed8e26
  - Beleg: test · `provider-profiles.test.ts`: Version 2 · 105ed8e26
- [x] Der Verlauf geht nur an die Adresse von Ollama, die der Nutzer eingestellt hat.
  - Beleg: code · `ollamaTurns` ruft das Modell nur über `OllamaApi`, die `ollamaOn` an `127.0.0.1` und den eingestellten Port bindet · 105ed8e26
- [x] Was danach anders bleibt, steht in der Tabelle in 17 und als kurzes Wort im Profil.
  - Beleg: doc · Tabelle in 17 · 105ed8e26
  - Beleg: test · `InboxOllama.test.ts`: „eigene Einstellungen“ steht nicht zur Wahl · 105ed8e26

## Comments

2026-12-24, Entscheidungen beim Bauen:

- **Kein „eigene Einstellungen“ (`full`).** Bei Claude und Codex heißt es: Befehle nach den Regeln des Nutzers in deren Programm. Für Ollama hat Minimap keine solchen Regeln, nur Freigaben je Session im Chat, und die selbst eingetragenen MCP-Server fragen bei jedem Aufruf. Ohne Regeln wäre `full` eine Shell ohne Schutz. Ein von Hand so gespeichertes Profil startet nicht.
- **Kein Standardmodell.** Ollama hat keines; ein Profil ohne Modell endet als „Modell fehlt“, statt dass Minimap still eines wählt.
- **Geschützte Dateien.** `.git`, `.claude`, `.codex`, `.agents`, `.gemini`, `.vscode`, `.idea`, `.husky`, `.gitconfig`, `.gitmodules`, `.mcp.json`, `.claude.json` und `.ripgreprc` ändert ein Turn nie, denn sie steuern Werkzeuge außerhalb des Turns.
- **Voller Verlauf.** Ab der Hälfte des Kontextfensters verwirft Minimap den Verlauf, und die nächste Nachricht baut die Session aus dem Gespräch neu auf. Verläufe liegen höchstens 30 Tage.
- **Sperren des Kontos** gibt es nicht; ein Limit von Claude hält Ollama nicht auf.

Mit Ollama 0.40.25 gemessen (nur `gemma3:latest` lag vor, ohne Werkzeuge): Das Modell wird als „Modell ohne Werkzeuge“ abgewiesen, ein unbekanntes als „Modell fehlt“, und die Nachfrage in fester Form (`format`) liefert eine gültige Entscheidung. **Nicht gemessen:** ein ganzer Turn mit Werkzeugen und einem echten Modell; dafür braucht es ein Modell mit Werkzeugen, etwa `qwen3:1.7b`.
