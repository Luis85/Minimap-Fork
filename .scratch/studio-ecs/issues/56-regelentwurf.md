# 56: Tabellenkopien als bearbeitbaren Graphen speichern

**What to build:** Verbinde den vorhandenen Grapheditor mit der geordneten Tabellenkopie. Bearbeite Bedingungen und Reihenfolge im Entwurf. Die eingebaute Fassung und produktive Auswahl bleiben geschützt.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 54, 55

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Tabelle → Graph → Tabelle erhält Zeilen-IDs, Priorität und Rückfall. Position und Zoom ändern die fachliche Revision nicht.
  - Prüfung: critical · Ein reiner Positionswechsel erzeugt keine fachliche Änderung · studio
- [ ] Ein Tastaturweg kann zwei Zeilen verschieben, die Auswirkung vergleichen und die Änderung zurücknehmen.
  - Prüfung: critical · Verschieben einer überlappenden Zeile ändert die Probe, Rücknahme stellt sie wieder her · studio
- [ ] Eine gespeicherte Kopie öffnet mit gleichem Ergebnis. Ein beliebiger Graph erhält keine Ausführungsberechtigung.
  - Prüfung: review · Neuöffnen erhält den Entwurf und lässt die aktive Fassung unangetastet · studio

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
