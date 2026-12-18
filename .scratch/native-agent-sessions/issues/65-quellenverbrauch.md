---
stage: build
---

# 65: M15 · Verbrauch nach verwendeter Quelle ausweisen

**What to build:** Übermittelte Fassungen im bestehenden Kontext-Popover nachvollziehbar darstellen.

**Type:** task

**Blocked by:** 63

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Grundkontext, Entwurf und nachgeladene Inhalte unterscheiden. Bei geänderter Quelle bleibt die tatsächlich verwendete Fassung sichtbar.
- [ ] Anbieterwerte und Schätzungen getrennt markieren, fehlende Anteile unbekannt lassen. Keine scheinpräzise Aufteilung aus Differenzen oder Gleichsetzung mit Abrechnung.
- [ ] Nach Modellwechsel, Verdichtung und Widerruf keine veralteten Belegungen als aktuell und keine geschützten Inhalte in der Historie zeigen.

## Comments

Welle 3 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D07, D14, D40](../specs/m15-entscheidungen.md) · Dachkriterien 37.01

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 8 (8c8263c80, 5c995f310, Merge 4b2c5021a), Prüfung am Ende. Kein eigener Bestand, kein Schemaschritt. Gesendeter Inhalt zeigt „Umfang unbekannt“ (Clickdummy: „geschätzt 1.600“), weil Verwendungen keine Größe speichern. Offen: `work-context-sources.changed` fehlt nach `settleSources` (offenes Popover bleibt bei reinem Quellversand auf „Noch nicht gesendet“); kein eigener Test für Verdichtung.
