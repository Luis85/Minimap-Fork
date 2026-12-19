# Ollama als eigener Anbieter

Entschieden vom Nutzer am 19. Dezember 2026 für den Bereich [Ollama Integration](../../.scratch/ollama-integration/spec.md). Ergänzt [ADR 0020](0020-agent-provider.md) und Q1 der [Agent Providers](../../.scratch/agent-providers/spec.md).

**Ausgangslage.** Q1 sagt: „Die Agentenlaufzeit bestimmt den Anbieter. Claude Code bleibt Claude Code, auch wenn ein anderes System das Modell bereitstellt.“ Ollama ist keine Agentenlaufzeit, sondern ein lokaler Modellserver. Nach Q1 wäre Ollama nur eine Modellquelle für Claude Code oder Codex, also eine *Instanz*. Damit könnte Minimap aber keine eigenen Werkzeuge für lokale KI anbieten, denn Werkzeuge und Schleife gehörten der fremden Laufzeit.

**Entscheidung.**

- **Eigener Anbieter `ollama`.** Ollama steht in der Anbieterauswahl gleichrangig neben Claude, Gemini und Codex.
- **Minimap ist die Laufzeit.** Für diesen Anbieter führt Minimap die Agentenschleife selbst im Hauptprozess: Modellaufruf über die HTTP-API von Ollama, Werkzeugaufrufe, Freigaben, Verlauf. Kein eigener Daemon (ADR 0024).
- **Q1 gilt weiter für fremde Laufzeiten.** Claude Code gegen ein Ollama-Modell bleibt Claude Code. Diese Ausnahme betrifft nur die Laufzeit, die Minimap selbst stellt.

**Warum.** Lokale Modelle brauchen andere Werkzeuge als Cloud-Agenten: kleinere Kontexte, Modelle mit schwacher oder fehlender Werkzeugunterstützung, Abläufe ohne Netz. Das kann Minimap nur gestalten, wenn ihm die Schleife gehört.

**Verworfen.**

- **Ollama nur als Modellquelle für Claude Code oder Codex** (Instanz nach Q1): kleiner, verwendet vorhandene Wege, lässt aber keine eigenen Werkzeuge zu.
- **Eine fremde Open-Source-Laufzeit einbetten:** wieder eine fremde Schleife mit fremden Werkzeugen, dazu eine weitere Abhängigkeit.

**Folgen.**

- Minimap trägt erstmals selbst Verantwortung für Werkzeugausführung: Freigaben, Arbeitsordner, Abbruch und „nie zwei Schreiber in einer Session“ muss der Adapter selbst sichern. Das klärt das Grilling (ollama-integration/02), bevor gebaut wird.
- Gespräche speichert Minimap selbst, weil Ollama keine Gespräche hält.
- Die Begriffsdefinition **Agentenanbieter** im `GLOSSARY.md` wird nach dem Grilling um diesen Fall ergänzt.
