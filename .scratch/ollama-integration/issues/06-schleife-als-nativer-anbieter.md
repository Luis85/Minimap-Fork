# 06: Die Schleife als nativer Anbieter

**What to build:** `NativeAgentProvider` für Ollama: Stream über `/api/chat`, Werkzeugaufrufe über das Register, Freigaben, eigener Kontextspeicher, Systemprompt, Kontextgröße, Denken, Unterbrechen und Fehler.

**Type:** task

**Blocked by:** 04, 05

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Start, Fortsetzen nach Neustart, Unterbrechen und Antworten laufen über den nativen Port; ein Schreiber je Session über den vorhandenen Besitzschutz.
- [ ] Der volle Kontext liegt je Gespräch unter `ollama/<threadId>.json` in den App-Daten; Löschen der Session löscht die Datei (G10). Das Modell ist je Session fest (G22).
- [ ] Systemprompt nach G17 mit `AGENTS.md`; `num_ctx` aus den Einstellungen, Vorgabe 8192; Überlauf endet mit „Kontext voll“ (G7).
- [ ] Denken nur bei Modellen mit `thinking` und eingeschaltetem Schalter, als eigene Ereignisse (G20); Modelle ohne Werkzeuge laufen ohne Werkzeuge (G6).
- [ ] Unterbrechen nach G16; Absturz des Servers ohne Wiederholung mit dem Grund aus G18; Fehler aus HTTP-Status und Fähigkeiten, nicht aus Texten.
- [ ] Tokens je Lauf und Kontextfüllung werden gemeldet (G21). Tests gegen den Fake decken Abbruch, Absturz, Reload und konkurrierende Fenster ab.
- [ ] Nach 25 Werkzeugaufrufen in einem Lauf endet er mit „Schrittgrenze erreicht“ als Wort; eine neue Nachricht setzt fort (G27).

## Comments
