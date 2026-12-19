---
title: "Ollama Integration"
description: "Lokale Modelle über Ollama als eigener Anbieter: Minimap führt die Agentenschleife selbst und bietet später eigene Werkzeuge für lokale KI."
---

# Ollama Integration

## Ziel

Ollama wird ein eigener **Agentenanbieter** neben Claude Code, Gemini und Codex. Anders als diese ist Ollama keine Agentenlaufzeit, sondern ein lokaler Modellserver. Die Agentenschleife, also Modellaufruf, Werkzeugaufrufe, Freigaben und Verlauf, stellt deshalb Minimap selbst bereit. So kann Minimap später Werkzeuge anbieten, die gezielt für lokale KI gedacht sind, statt nur eine fremde CLI zu starten.

Entscheidung und Abgrenzung zu Q1 der [Agent Providers](../agent-providers/spec.md): [ADR 0029](../../docs/adr/0029-ollama-als-eigener-anbieter.md).

## Nutzer

Entwicklerinnen und Entwickler, die mit lokalen Modellen arbeiten wollen, ohne Cloud-Konto, offline oder weil Daten den Rechner nicht verlassen sollen. Ollama installieren, starten und Modelle laden ist Sache des Nutzers, wie bei den anderen Anbietern die Anmeldung.

## Festgelegt

- **Eigener Anbieter** mit eigener ID `ollama`, kein Profil von Claude Code oder Codex (ADR 0029).
- **Minimap führt die Schleife** im Hauptprozess gegen die HTTP-API von Ollama. Kein zusätzlicher Daemon (ADR 0024), keine fremde Agenten-CLI dazwischen.
- **Zurückhaltend gegenüber Ollama:** Minimap lädt, löscht oder ändert keine Modelle und keine Ollama-Konfiguration ohne ausdrücklichen Klick. Die Verfügbarkeitsprobe löst keine Modellanfrage aus.
- **Gemeinsamer Vertrag:** Der Adapter erfüllt `ProviderInstance` und die Konformitätsprüfung ([Rezept](../../docs/howto/agent-provider.md)); die Auswahl in der Oberfläche kommt ohne eigene Verzweigung aus.

## Offen (Grilling, Ticket 02)

- Session-Art: nur nativer Chat oder auch Terminal? Agent-Inbox und Autopilot als Turns?
- Werkzeuge der ersten Fassung (lesen, schreiben, bearbeiten, Shell, Suche) und ihr Freigabemodell; Sandbox und Arbeitsordner.
- Wo Gespräch und Verlauf liegen, da Ollama selbst keine Gespräche speichert.
- Modellwahl, Fähigkeiten (`tools`, `thinking`, Kontextlänge) und was bei Modellen ohne Werkzeugunterstützung geschieht.
- Kontextfenster und Verdichtung langer Gespräche.
- Entfernte Ollama-Hosts (`OLLAMA_HOST`) und was das für die Zusage „Daten bleiben lokal“ heißt.
- Umfang der späteren „lokalen KI-Werkzeuge“ und welche Naht die erste Fassung dafür offen lassen muss.

## Tickets

[issues/](issues/)
