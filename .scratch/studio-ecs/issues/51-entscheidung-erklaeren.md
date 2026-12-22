---
stage: build
---

# 51: Die entscheidende Zeile im Studio zeigen

**What to build:** Unter Regeln die Originalfassung oder Kopie aus denselben Daten erklären. Für die Bedienung genügen Punktwerte, Schlüssel und der optionale zweite Treffer.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 10, 50

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Reihenfolge der Bedingungen, Ergebnisse und der Rückfall entsprechen der aktiven Tabellendefinition. Jede Zeile hat einen textlichen Prüfstatus.
  - Prüfung: critical · Die gewinnende Zeile trägt eine Bezeichnung und spätere Zeilen erscheinen übersprungen · studio
- [ ] Bei 95 und 64 Punkten mit Schlüssel zeigt die Kopie mit Abstand 32 eine andere Entscheidung als die Vorgabe mit 30. Das Ändern der Probe speichert nichts.
  - Prüfung: critical · Abstand 31 wird mit 32 als mehrdeutig und mit 30 als zugeordnet erklärt · studio
- [ ] Einzelner Treffer, 89,9 Punkte und unzulässige Eingaben sind abgedeckt. Texte stehen auf Deutsch und Englisch zur Verfügung.
  - Prüfung: review · 89,9 ohne zweiten Treffer ergibt einen Vorschlag, leere Eingabe keine Spur · studio

## Comments

![Die Kopie erklärt die Mehrdeutigkeit bei einem Abstand von 31](assets/51-entscheidung-erklaeren-1.png)

22.12.2026 · In #292 begonnen. Prüfung am gemeinsamen Stand.
