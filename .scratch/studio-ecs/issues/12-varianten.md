---
stage: build
---

# 12: Kopien vergleichen und lokal aktivieren

**What to build:** Eine eigene Variante behält die Herkunft des Originals. Ein Vergleich zeigt beide Ergebnisse je Testfall und die veränderten Knoten. Aktivierung gilt je Umgebung.

**Type:** task

**Plan:** [Entscheidungen D3, D4, D10](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 04, 11

**Status:** ready-for-agent

## Umsetzungsschnitt

Nur die Auswahl der Variante pro Umgebung lokal speichern. Im Vergleich 95 und 64 gegen 30 und 32 prüfen. Beim Umschalten einen bereits gestarteten Aufruf unverändert lassen. Ohne kompatible Variante sicheren Start mit Original anbieten.

## Abnahmekriterien

- [ ] Eine Kopie mit Mindestabstand 32 ergibt bei 95 und 64 Mehrdeutigkeit. Das Original und eine zweite Umgebung bleiben unverändert.
  - Prüfung: critical · Der Vergleich zeigt genau den geänderten Ergebnisweg · studio
- [ ] Nach Neustart wirkt genau eine Fassung. Rückkehr zum Standard bewahrt die Kopie und frühere Entscheidungen. Inkompatible Updates zeigen einen Dreiervergleich.
  - Prüfung: critical · Der Standard kehrt zurück und die Kopie bleibt separat abrufbar · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Vier Aufrufe vor Änderung, nach Aktivierung, nach Neustart und nach Rückkehr zum Standard · studio

## Comments

21.12.2026 · 0b90690d5 und 857a4cac9 · Die Kopie liegt im versionierten Projektmodell. Nur die aktive Auswahl gehört ins lokale Profil. Im Testprojekt wechselte 95/64 bei Abstand 32 von zugeordnet zu mehrdeutig. Das Zurücksetzen erneuert keine fremde Schreibgrundlage.

21.12.2026 · Übergabe an den Autopilot. Original und Kopie mit festem Punktepaar.
