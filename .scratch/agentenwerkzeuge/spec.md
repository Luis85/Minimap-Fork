---
title: "Werkzeuge von Agenten"
description: "Agenten bauen Werkzeuge, die andere Agenten nutzen können. Ein Werkzeug bringt seine Rechte mit, gibt aber nie mehr, als der aufrufende Agent schon darf."
epic: "agent-harness"
---

# Werkzeuge von Agenten

Ein Agent soll ein Werkzeug bauen dürfen, das andere Agenten später nutzen, ähnlich wie der Code Mode von Claude Code. Das Werkzeug bringt seine eigenen Rechte mit. Die Idee kam am 18. Dezember 2026 vom Product Owner während der Harness-Recherche.

**Stand 18. Dezember 2026.** Idee mit Rechercheergebnis, noch nicht gegrillt. Gehört zum Epic [Agent Harness](../agent-harness/spec.md).

## Was die Recherche zeigt

- **Code Mode ist etwas anderes.** Laut Doku (experimentell, nicht selbst geprüft) schreibt das Modell in Claude Code Wegwerf-Code, der vorhandene Werkzeuge unter deren Regeln aufruft. Gespeichert und geteilt wird nichts. Näher an der Idee sind Skills, die ein Agent anlegt, und Anthropics Muster „Code als Skill speichern“.
- **Mitgebrachte Rechte dürfen nicht erweitern.** Bringt ein Werkzeug Rechte mit, die der Aufrufer nicht hat, handelt ein eingeschränkter Agent mit fremden Rechten. Skills mit `allowed-tools` tun laut Doku genau das (noch nicht selbst geprüft, siehe [02](issues/02-rechte-eines-werkzeugs-grillen.md)). Beschreibungen und Ausgaben eines Werkzeugs sind zudem ein Kanal für eingeschleuste Anweisungen. Darum gilt: Das wirksame Recht ist die Schnittmenge aus Werkzeug und Aufrufer, wie ADR 0020 es für die Agent-Inbox schon festlegt.
- **Durchsetzbar nur über Minimap.** Ein Recht lässt sich nur prüfen, wo die Wirkung durch Minimaps Gateway läuft (Studio-Muster: stdio-MCP-Server je Lauf, Prüfung von Token, Freigabe und Session) oder wo Minimap das Werkzeug selbst ausführt.
- **Nur deklarativ.** Werkzeuge als Code liefen mit allen Rechten des Nutzers und widersprechen dem Grundsatz „Aus Projektdateien wird kein Code ausgeführt“. Deklarative Werkzeuge (Daten mit Schema, ausgeführt von Minimap) passen.
- **Erreichbar nur für Sessions, die Minimap startet.** Claude Code nimmt MCP-Server nur beim Start über `--mcp-config` und `--allowedTools`. Codex bekommt Host-Werkzeuge in Draft-PR #111 über `dynamicTools`, derzeit nur mit einer experimentellen API und einer festen Codex-Version.

## Bezug zu laufender Arbeit

- Draft-PR #49: MCP-Werkzeuge zum Bauen von Erweiterungen (`scaffold_extension`, `build_extension`) mit Vertrauensfrage je Ordner und Inhaltshash. Bietet Erweiterungen nicht als Werkzeug für Agenten an.
- Draft-PR #75: `define_component`, Definitionen sind Daten und bringen keine neuen Werkzeuge.
- Draft-PR #111: Host-Werkzeuge für Codex und eine Freigabe je Session mit Budget, geprüft im Hauptprozess.

## Offene Fragen

- Wer darf ein Werkzeug anlegen, und wer gibt es für andere Agenten frei?
- Wo liegt ein Werkzeug: in den Nutzerdaten oder im Repo? Im Repo wäre es eine Projektdatei.
- Wie sieht ein Agent, welche Werkzeuge es gibt, wenn die Liste erst beim Start der Session feststeht?

## Tickets

- [01 · Spike: ein deklaratives Werkzeug hinter Minimaps Gateway](issues/01-spike-deklaratives-werkzeug.md)
- [02 · Rechte eines Werkzeugs grillen](issues/02-rechte-eines-werkzeugs-grillen.md)
- [03 · Ein Register für Agentenwerkzeuge](issues/03-werkzeugregister.md)
