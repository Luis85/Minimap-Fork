# 05: Ereignisse mit dem Kern verbinden

**What to build:** ECS-Systeme abonnieren typisierte Tatsachen des Katalogs aus PR #288. Der Adapter trennt Zustand, Strom und Befehl und markiert Simulation und Wiedergabe.

**Type:** task

**Plan:** [Entscheidungen D6, D11, D12](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md) · [App, Kern und Plugins](../../architecture/specs/plugin-app-core.md)

**Blocked by:** 03, testarchitektur/95, erweiterungen/51

**Status:** needs-info

## Umsetzungsschnitt

Die Ereignisse aus src/shared/contract/events und die Anmeldung aus #288 nutzen. Nur Tatsachen abonnieren. Test mit Lücke, doppelter Zustellung und einem Leser ohne Eingriffsrecht. Keine Einführung eines Ersatzkatalogs.

Die produktive Anbindung verwendet den integrierten Katalog und den bestätigten Lesepfad. Projektfremde und alte Ereignisse ohne eindeutig zuordenbare Herkunft dürfen keine Ausführung auslösen. Vor einer erneuten Freigabe den Integrationsnachweis und die Rechteentscheidung prüfen.

## Abnahmekriterien

- [ ] Ein zweimal geliefertes ticket.created löst genau einen Folgeauftrag aus. Nach einer Lücke wird der Quellstand neu gelesen.
  - Prüfung: critical · Zwei Zustellungen ergeben genau einen Auftrag · manual
- [ ] Eine reine Anzeige kann weder in den Workflow eingreifen noch einen echten Lauf aus einer Simulation starten. Bei fehlender Trennung bleibt der fremde Eingriff aus.
  - Prüfung: critical · Eine Simulation erreicht keinen echten Ausführungsadapter · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Vertragstest für Wiederholung, Initialisierung, fehlende Berechtigung und verspätete Meldung · manual

## Comments

21.12.2026 · Die Ticketnummern sind nach #300 eindeutig. Katalog und Eingriffe liegen im Zielzweig. [ADR 0040](../../../docs/adr/0040-gefilterte-ereignissicht.md) legt die gefilterte Lesesicht fest. Vor der Verbindung mit produktiven ECS-Systemen fehlen weiterhin erweiterungen/51 und der gemeinsame Vertragstest testarchitektur/95.

21.12.2026 · Zurückgestellt. #288 kollidiert bei den Nummern. Katalog 123/124 und Trennung der Eingriffe 136 auf dem Zielstand verifizieren.

21.12.2026 · Nachtrag zur Klärung. Die Zuordnung läuft über prozesse-und-zusammenbau/13. Erst nach den beiden neuen Blockern und einem Abgleich am Zielstand neu entscheiden.
