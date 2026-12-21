# 26: Parallele Beiträge und Teamübergaben

**What to build:** Beiträge von Menschen und Agenten enthalten Urheber, Rolle, Ziel, Basisrevision und Vorschau. Personenbezogene Einstellungen bleiben lokal.

**Type:** task

**Plan:** [Entscheidungen D4, D5, D14](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 19, 25, workflows/26

**Status:** needs-triage

## Umsetzungsschnitt

Der lokale Vergleich ordnet Vorschläge nach Verfasser, Ziel und Revision zu. Eine zweite lokale Identität simuliert die Gegenstelle. Eine wirkliche Übergabe erfordert einen getrennt abgestimmten Teamdienst.

## Abnahmekriterien

- [ ] Zwei Vorschläge auf denselben Stand lassen sich vergleichen. Nach dem ersten Anwenden erfordert der zweite eine neue Prüfung.
  - Prüfung: critical · Ein veralteter Vorschlag muss erneut geprüft werden · manual
- [ ] Eine Übergabe ist auch ohne laufende Ursprungssession lesbar. Fehlende Teamverbindung zeigt den letzten bekannten Stand und verspricht keine exklusive Übernahme.
  - Prüfung: critical · Der Empfänger sieht keine lokale Sessionkennung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Zwei simulierte Clients, konkurrierende Änderung, widerrufener Zugriff und Wiederverbindung · manual

## Comments
