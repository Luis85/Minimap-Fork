---
stage: build
---

# 70: M15 · Bestätigte Fortsetzung in neuem Chat anbieten

**What to build:** Unabhängig von nativer Verdichtung einen bearbeitbaren Übergabeentwurf anbieten.

**Type:** task

**Blocked by:** 62, 64, 65

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Mit und ohne native Fähigkeit verfügbar. Grundkontext prüfen, redigieren und Empfänger wechseln. Nachgeladene Details nur bei erneuter ausdrücklicher Auswahl.
- [ ] Abbrechen erhält Quellchat und Arbeitsstand. Entwurf öffnen sendet nichts. Erst ausdrücklicher Auftrag übermittelt einmalig die bestätigte Fassung.
- [ ] Zwischenzeitlicher Widerruf erzwingt neue Prüfung. Gespräch und bestehende Entwürfe bleiben nach Neustart lesbar.

## Comments

Welle 4 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D07, D22, D36, D37, D41](../specs/m15-entscheidungen.md) · Dachkriterien 38.02

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 9 (d110902a4 bis 8fe74ee61, Merge des Feature-Branchs f2a34a59a, Merge de08541c0), Prüfung am Ende. Schemaschritt 14 (`continuations`, im Löschplan). Bestätigter Text als Zusammenfassung (64), Anhang `minimap-continuation.md`, Prüfung beim Versand wie 58. Verwaiste Vormerkung wird beim Öffnen als ungewiss abgerechnet; danach hält der Chat den Versand bis zur neuen Prüfung. Offen: beim Löschen des Arbeitsstands verschwindet der Übergabe-Chip ohne „Quelle gelöscht“.
