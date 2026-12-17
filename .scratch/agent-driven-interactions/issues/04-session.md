# 04: Erste Seite im vertrauenswürdigen App-Rahmen beantworten

**What to build:** Verbinde einen lokalen Custom-Gast, den v1-Controller und die Outbox für eine einzelne Auswahl im App-Rahmen. Verwende den Test-Provider aus 02.

**Type:** task

**Blocked by:** 02, 03, 06

**Status:** ready-for-agent

Plan: [Q7, Q23–26, Q38, Q53–54, Q81](../specs/entscheidungen.md) · [Auftrag 04](../specs/uebergabe.md#auftrag-04) · [MCP und SDK](../specs/vertrag.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Testgrenze: Verwende den stabilen Port aus 02, den Gast aus 03 und das lokale Repository aus 06. Die Übersicht und der native Composer folgen separat.

## Abnahmekriterien

- [ ] Ein minimales SDK meldet Auswahl und Anfrage. Der App-Rahmen zeigt Herkunft und Antwortvorschau und bestätigt ausschließlich die aktive Fassung.
- [ ] Eine Auswahl bleibt lokal. Versand, Ablehnung und eigene Antwort liefern unterscheidbare Ereignisse. Doppelklick sendet nur einmal.
- [ ] Bei fehlender Zustellung bleibt die gespeicherte Antwort sichtbar. Das Statuswort bleibt zugänglich.
- [ ] Der Hauptprozess verbindet die Zustandsübergänge aus 01 mit Port 02 und Speicher 06. Ein Integrationstest startet eine Custom-Frage und prüft das zugehörige strukturierte Tool-Ergebnis einschließlich Bestätigung. Nicht implementierte Zwecke bleiben aus der Fähigkeitsliste ausgeschlossen.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
