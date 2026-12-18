---
stage: build
---

# 61: M15 · Vorschläge und direkte Agentenbeiträge verarbeiten

**What to build:** Fachliche Beiträge mit Herkunft und konfigurierbarer Zustimmung verarbeiten.

**Type:** task

**Blocked by:** 60

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Bei Standardrechten Fortschritt, betroffene Dateien, Testergebnisse und erledigte Aufgaben automatisch nachführen. Agentenaussagen nicht als geprüfte Messungen ausgeben.
- [ ] Ziele, Anforderungen, Architektur, Entscheidungen, Blocker, offene Aufgaben, nächste Schritte und verworfene Ansätze standardmäßig vorschlagen. Zwei Vorschläge unabhängig entscheiden.
- [ ] Ablehnen verändert keinen verbindlichen Inhalt. Annahme prüft Basis, Zustand und Rechte erneut. Bewusst erlaubte direkte Änderungen bleiben auf das Schreibziel begrenzt.

## Comments

Welle 3 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D03, D04, D09, D20, D21, D23, D43](../specs/m15-entscheidungen.md) · Dachkriterien 39.17, 39.28

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 7 (6d932c9ce bis 8a6cadac5, Merge des Feature-Branchs 70be1e06f, Merge 25580c845), Prüfung am Ende. Offene Punkte stehen in der Sammelliste im [Lauf](../specs/m15-lauf.md).
