---
stage: build
---

# 53: M15 · Ribbon, Projektliste und Editor verbinden

**What to build:** Arbeitsstände in den bestehenden Fensterrahmen und die Navigation einfügen.

**Type:** task

**Blocked by:** 51

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ribbon in beiden Breiten, Suche, Befehl, Zurück und Vorwärts öffnen denselben Bereich auf Deutsch und Englisch. Bisherige Bereichskennungen bleiben gültig.
- [ ] Liste zeigt Namen, Zustand als Wort, Verknüpfungen und letzte Änderung. Filter, Suche, leere Trefferliste und zwei parallele Projekte prüfen.
- [ ] Bearbeitung im Hauptbereich bleibt beim Wechsel zwischen Ständen und Fenstern erhalten. Schmaler Modus verdeckt den Editor nicht mit zwei gleichzeitigen Schubladen.

- [ ] D50 · Zwischen zwei Projekten mit unterschiedlichen rechten Ansichten wechseln. Chat-, Studio- und Terminalentwürfe des vorigen Projekts sind weder sichtbar noch sendebereit. Direkte Auswahl, Zurück und Vorwärts stellen nur die Auswahl des Zielprojekts wieder her.
- [ ] D53 · Die Wiederherstellung berücksichtigt die aktuelle Breite. Bei geschlossenem Seitenbereich zeigt der Schalter einen vorhandenen Entwurf sichtbar und über seinen zugänglichen Namen an.

## Comments

Für D46 den gemeinsamen Einstieg vorbereiten. 74 übernimmt die bisherige Worktree-Navigation im selben Integrationsstand. Keine Zwischenveröffentlichung mit doppeltem Ribbon oder unerreichbaren Aktionen.

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D01, D02, D06](../specs/m15-entscheidungen.md) · Dachkriterien 39.01

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 4 (4e9f33d97 bis a43ffe2b1), Prüfung am Ende. Ein Fenster ist ein Projekt; D50 gilt über getrennte Zustände je Fenster, kein Projektumschalter im Fenster. Bereich steht vor `worktrees`, damit 74 die Positionen stabil hält. Verknüpfungen zeigen bis 75 „Ohne Verknüpfung“. D53 bezieht sich auf ungesendete Chat- und Studioentwürfe im rechten Bereich.
