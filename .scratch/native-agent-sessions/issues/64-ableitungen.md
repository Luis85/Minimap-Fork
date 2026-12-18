---
stage: build
---

# 64: M15 · Zusammenfassungen und redigierte Texte schützen

**What to build:** Zusammenfassungen vor dem Erstellen filtern und als abgeleitete Dokumente behandeln.

**Type:** task

**Blocked by:** 61, 63

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Lokalen Überblick ohne Anbieter erzeugen. Bei Agentenauftrag ausschließlich für Empfänger und Zweck zulässige Quellen übergeben.
- [ ] Quellen, Abschnitte, Versionen, Ersteller, Zeitpunkt und Zweck je Dokument prüfen. Bei unklarer Herkunft keine automatische Weitergabe. Veraltete Texte kenntlich machen.
- [ ] Wird eine Quelle privat, betroffene Ableitung vor Verwendung sperren oder sicher neu erstellen. Bewusst redigierter Text erfordert eigene Freigabe und ändert kein Quellrecht.

## Comments

Welle 3 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D09, D17, D25, D36, D37](../specs/m15-entscheidungen.md)

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 8 (851f57e05 bis d2401b122, Merge f25640b9c), Prüfung am Ende. Schemaschritt 10 (`derivations`). Reiter „Ableitungen“ ist eine Entwurfsentscheidung (kein Clickdummy-Bildschirm). `summaryMaterial`, `summarize`, `useDerivation` sind Nahtstellen für 66, 67, 70, 72 und haben noch keinen Aufrufer. Keine eigenen Ereignisse.
