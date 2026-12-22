---
stage: verify
---

# 56: Tabellenkopien als bearbeitbaren Graphen speichern

**What to build:** Verbinde den vorhandenen Grapheditor mit der geordneten Tabellenkopie. Bearbeite Bedingungen und Reihenfolge im Entwurf. Die eingebaute Fassung und produktive Auswahl bleiben geschützt.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 54, 55

**Status:** ready-for-agent

## Abnahmekriterien

- [x] Tabelle → Graph → Tabelle erhält Zeilen-IDs, Priorität und Rückfall. Position und Zoom ändern die fachliche Revision nicht.
  - Prüfung: critical · Ein reiner Positionswechsel erzeugt keine fachliche Änderung · studio
  - Beleg: test · marking-draft.test.ts und MarkingDraft.test.ts prüfen Reihenfolge und Rückfall. Eine Änderung der Knotenposition erzeugt keine fachliche Bearbeitung. · 68bf09d3b
- [x] Ein Tastaturweg kann zwei Zeilen verschieben, die Auswirkung vergleichen und die Änderung zurücknehmen.
  - Prüfung: critical · Verschieben einer überlappenden Zeile ändert die Probe, Rücknahme stellt sie wieder her · studio
  - Beleg: test · Zwei passende Zeilen wechseln durch Verschieben die Priorität. Rückgängig stellt die vorherige Entscheidung wieder her. Die Schaltflächen sind per Tastatur erreichbar. · 68bf09d3b
- [x] Eine gespeicherte Kopie öffnet mit gleichem Ergebnis. Ein beliebiger Graph erhält keine Ausführungsberechtigung.
  - Prüfung: review · Neuöffnen erhält den Entwurf und lässt die aktive Fassung unangetastet · studio
  - Beleg: test · product-model.test.ts lädt die verschobene Zeile aus dem Projekt erneut. Eine Aktivierung des Entwurfs allein ergibt incompatible. · 68bf09d3b

## Comments

22.12.2026 · [CI für 68bf09d3b bestanden](https://github.com/MichaelKayos/Minimap/actions/runs/51003981454). Lokaler Vorlauf mit TS2345 und acht fehlgeschlagenen Tests während der Integration. Im Nachlauf bestanden alle 40 Tests der fünf erneut geprüften Dateien. [Prüfprotokoll und Grenzen](../research/revisionen-und-regeln.md#prüfung-der-integration).

![Gespeicherte Reihenfolge im Graphen](assets/56-regelentwurf-1.png)

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
