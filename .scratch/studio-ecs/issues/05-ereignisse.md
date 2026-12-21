# 05: Ereignisse mit dem Kern verbinden

**What to build:** ECS-Systeme abonnieren typisierte Tatsachen des Katalogs aus PR #288. Der Adapter trennt Zustand, Strom und Befehl und markiert Simulation und Wiedergabe.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein zweimal geliefertes ticket.created löst genau einen Folgeauftrag aus. Nach einer Lücke wird der Quellstand neu gelesen.
  - Prüfung: critical · Zwei Zustellungen ergeben genau einen Auftrag · manual
- [ ] Eine reine Anzeige kann weder in den Workflow eingreifen noch einen echten Lauf aus einer Simulation starten. Bei fehlender Trennung bleibt der fremde Eingriff aus.
  - Prüfung: critical · Eine Simulation erreicht keinen echten Ausführungsadapter · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Vertragstest für Wiederholung, Initialisierung, fehlende Berechtigung und verspätete Meldung · manual

## Comments
