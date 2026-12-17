---
stage: build
---

# 55: M15 · Konkurrierende Fassungen direkt entscheiden

**What to build:** Im Hauptbereich beide Fassungen mit Basis und Herkunft vergleichen und lösen.

**Type:** task

**Blocked by:** 53

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eigene und andere Fassung sind gleich gewichtet und direkt wählbar. Im schmalen Fenster stehen sie untereinander. Ablehnen lässt sich zurücknehmen.
- [ ] Kombinieren öffnet beide Texte als editierbaren Entwurf. Abbruch erhält beide Varianten. Unabhängige Einträge bleiben bearbeitbar.
- [ ] Eine dritte Änderung während der Entscheidung erzwingt einen erneuten Vergleich. Tastaturfokus bleibt beim nächsten sinnvollen Prüfschritt.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D04, D06, D23, D43](../specs/m15-entscheidungen.md) · Dachkriterien 39.02, 39.33

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 5 (f6efe024a, 1a91d1de6, 04fcba885), Prüfung am Ende. Entscheidungen laufen als normale Änderung mit Vorgangs-ID und Rechteprüfung. Offen: Rücknahme nur für die letzte Ablehnung im Fenster, Kombinationsentwurf nur im Speicher. Das Stapeln im schmalen Fenster ist nur live belegbar.
