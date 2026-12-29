---
title: "OpenTelemetry"
description: "Klärt, ob und wofür Minimap den offenen Standard OpenTelemetry für Messwerte, Protokolle und Abläufe nutzen soll."
epic: "integrations"
---

# OpenTelemetry

Stand 27. Dezember 2026: nur eine Frage, noch kein Vorhaben. Die erste Runde der Research empfiehlt vorläufig, es zurückzustellen ([Ergebnis](research/nutzen-und-eignung/README.md)). Ticket: [01](issues/01-nutzen-und-eignung.md).

## Entscheidungen

1. **Zurückgestellt** (Nutzer, 27. Dezember 2026): Minimap baut vorerst nichts mit OpenTelemetry (K0). Neu bewerten, wenn im Alltag Daten fehlen, die Transkripte, Kosten und Systemmonitor nicht liefern, zum Beispiel Wartezeiten auf Freigaben.

## Frage

Passt OpenTelemetry zu Minimap, und welchen Nutzen hätten wir davon, den die vorhandenen Wege nicht schon bringen?

## Mögliche Einsätze

Kandidaten für die Research, keine Entscheidungen:

- **K1 Empfangen:** Minimap nimmt lokal Telemetrie der Agenten entgegen, zum Beispiel für Tokens, Kosten, Dauer, Werkzeugaufrufe und Fehler.
- **K2 Selbst messen:** Minimap beschreibt seine eigenen Abläufe im Format von OpenTelemetry.
- **K3 Weitergeben:** Nutzer oder Teams senden ausgewählte Daten auf eigenen Wunsch an ihr eigenes Werkzeug.
- **K0 Nichts tun:** Die vorhandenen Wege reichen.

## Was es schon gibt

- [Kosten und Analytics](../kosten/spec.md) liest Tokens, Kosten und Dauer aus den Transkripten. Der Bereich schließt eine Konfiguration von OpenTelemetry in Claude Code aus: „Minimap liest nur“.
- [Systemmonitor, Plan zur Diagnostik](../systemmonitor/specs/diagnostik.md) beschreibt eigene Protokolle, Messungen und Traces. Entscheidung 4 dort: kein Netzwerkexport, keine Prompts, Antworten oder Pfade im Diagnosezusatz.
- [Always-on Agents](../always-on-agents/spec.md) hat einen OpenTelemetry-Empfänger aus einem früheren Konzept weggelassen.
- `PRODUCT.md` und [ADR 0028](../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md): keine Hooks und keine Änderung an der Konfiguration der Agenten außer Minimaps eigenen MCP-Einträgen auf Klick.

Spricht die Research für einen Weg, der einer dieser Festlegungen widerspricht, benennt sie den Widerspruch. Geändert wird die Festlegung nur vom Nutzer.

## Tickets

- [01 · Nutzen und Eignung von OpenTelemetry klären](issues/01-nutzen-und-eignung.md)
