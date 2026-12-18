---
stage: build
---

# 68: M15 · Externe Änderungen in beide Richtungen abgleichen

**What to build:** Gemeinsame Basis, lokale Fassung und Datei bei Import und Export vergleichen.

**Type:** task

**Blocked by:** 67

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Umbenannte und verschobene Einträge anhand der Kennungen zuordnen. Fehlende oder doppelte Kennungen und unbekannte Formate führen zu manueller Prüfung ohne Überschreiben.
- [ ] Zwei Konflikte gleichzeitig zeigen. Keine Vorauswahl. Lokale Fassung, Kombination und Dateifassung gleich gewichten. Kombinationsfeld nur nach Auswahl zeigen. Ohne vollständige Entscheidung bleibt Bestätigung gesperrt.
- [ ] Abbruch und veraltete Vorschau erhalten beide Fassungen und offene Entwürfe. Bestätigung wirkt nur in gewählter Richtung. Eigener Export erscheint nicht als fremder Import.
- [ ] Externe Texte dürfen weder Rechte noch Werkzeugaufrufe oder Bindungen erzeugen. Entfernen eines inzwischen privaten Abschnitts separat und ohne Offenlegung bestätigen.

## Comments

Welle 4 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D04, D15, D23, D26, D27, D44](../specs/m15-entscheidungen.md) · Dachkriterien 39.44, 39.45

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 10 (fb8921d61 bis b09742ed4, Merge des Feature-Branchs 3b238d33e, Merge 18a8f9c8f), Prüfung am Ende. Kein Schemaschritt (Basis als Prüfsummen in `exchanges`). Zuordnung nur über IDs; Verschieben zwischen Abschnitten und umbenannte Überschriften werden nicht importiert (dokumentiert). Offen: 72 leert Austausch- und Abgleich-Stores im Renderer beim Löschen nicht.
