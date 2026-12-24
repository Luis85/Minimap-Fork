# 61: Ollama als Anbieter der Inbox

**What to build:** Ein Agent mit einem lokalen Modell nimmt Aufträge der Inbox an und kann mit Minimaps eigenen Werkzeugen dasselbe wie einer mit Claude Code, mit demselben Schutz je Profil.

**Type:** task

**Blocked by:** 17

**Status:** needs-triage

Tabelle „Gleichstand der Anbieter in der Inbox“ in [17](17-codex-als-zweiter-provider.md) · `src/main/adapters/ollama/` · `src/main/local-agent/` (`folderTools`, `ownTools`) · `docs/howto/agent-provider.md`, Schritt 9 · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

Die Schleife für lokale Modelle und die Werkzeuge gibt es im Chat. Es fehlen das Modul `turns`, der Anbieter im Profil und Schreiben ohne Rückfrage, das trotzdem im Ordner bleibt.

## Abnahmekriterien

- [ ] Im Profil lässt sich Ollama mit einem seiner Modelle wählen. Fehlt Ollama oder das Modell, nennen Profil und Zustelldetails den Grund.
- [ ] „nur lesen“ hat genau `folderTools` (lesen, auflisten, finden, suchen, Bilder), „bearbeiten“ dazu die Schreibwerkzeuge im Ordner ohne Rückfrage, beide ohne Shell.
- [ ] „eigene Einstellungen“ hat dazu nur, was der Nutzer für Ollama freigegeben hat; der Rest wird abgelehnt.
- [ ] Ein Pfad außerhalb oder ein Werkzeug, das eine Freigabe braucht, endet als `permission-required`.
- [ ] Die Antwort ist eine gültige Entscheidung des Turns; sonst `invalid-result`.
- [ ] Session fortsetzen, Neuaufbau, Abbruch, Fristen und Neustart: Ollama steht in `tests/fakes/provider-turns.ts`; `provider-contract.test.ts`, `provider-profiles.test.ts` und `delivery-crash.test.ts` laufen mit seinem echten Adapter.
- [ ] Die Werkzeuge der Inbox (Version 2) laufen mit Ollama.
- [ ] Der Verlauf geht nur an die Adresse von Ollama, die der Nutzer eingestellt hat.
- [ ] Was danach anders bleibt, steht in der Tabelle in 17 und als kurzes Wort im Profil.
