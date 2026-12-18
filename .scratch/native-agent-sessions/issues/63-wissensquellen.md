---
stage: build
---

# 63: M15 · Weitere Quellen gezielt und nur lesend verwenden

**What to build:** Mehrere Quellen je Session mit Ziel, Projekt, Versionswahl und Verwendungsnachweis anzeigen.

**Type:** task

**Blocked by:** 60

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] A ist einziges Schreibziel, B dynamisch und C projektfremd fest. Quellenauswahl gewährt keine Dateirechte oder transitiven Zugriffe. Fremde Zielsession explizit wählen.
- [ ] Verknüpft, erstmals freigegeben, verwendet und widerrufen unterscheiden. Die verwendete V3 bleibt belegt, V4 erst nach tatsächlichem Nachladen ausweisen.
- [ ] Detaillierte Anforderungen, Entscheidungen, verworfene Ansätze, Tests und Dateiverweise einzeln nachladen. Gesprächsauszüge nur bei ausdrücklicher Auswahl. Abgeschlossener Quellstand bleibt abgeschlossen.
- [ ] Feste Version nach Entzug erneut anfordern. Alter Inhalt bleibt gesperrt. Aktive Quellen dynamisch und übrige fest vorbelegen, spätere Zustandswechsel lassen die Wahl intakt.

- [ ] D54 · Eine lediglich verknüpfte Wissensquelle von tatsächlich nachgeladener V1 unterscheiden. Widerruf sichtbar machen und eine spätere Änderung des Stands nicht rückwirkend als frühere Nutzung ausweisen.

## Comments

Welle 3 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D07, D12, D14, D19, D25, D31, D33](../specs/m15-entscheidungen.md) · Dachkriterien 39.04, 39.05, 39.06, 39.07, 39.08, 39.13, 39.41

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 7 (4e57f673c bis 5d58174b6, Merges des Feature-Branchs 6ba5b4c7e und 553b6c7fc, Merge 0bf09de44), Prüfung am Ende. Quellen hängen über `chainGates` hinter dem Grundkontext aus 58 am Versand (Grenze 8 Anhänge auf der Endliste). Gesprächsausschnitte als Quelle nicht modelliert (nur Abschnitte). Ende-zu-Ende mit beiden echten Gates nur über Typcheck belegt.
