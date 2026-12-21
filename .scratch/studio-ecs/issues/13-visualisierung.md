---
stage: build
---

# 13: Visualisierungen und Animationen ableiten

**What to build:** Eine Darstellung bindet Knoten, Verbindungen und Interaktionen an stabile Kennungen. Zeitliche Übergänge lesen die Spur der gewählten Fassung.

**Type:** task

**Plan:** [Entscheidungen D1, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 08, 09

**Status:** ready-for-agent

## Umsetzungsschnitt

Aus derselben Schritt-ID und derselben Spur eine Listenzeile und den aktiven Knoten ableiten. Vor- und Rücksprung ändern nur die Darstellung. Mit deaktivierten Animationen müssen alle Zustandswörter erhalten bleiben.

## Abnahmekriterien

- [ ] Graph, Liste und Wiedergabe zeigen beim gleichen Schritt dasselbe Objekt und Ergebnis. Die Geschwindigkeit beeinflusst nur die Darstellung.
  - Prüfung: standard · Der Wechsel zur Liste fokussiert dieselbe ID · studio
- [ ] Reduzierte Bewegung erhält Statuswort und Position. Ansichtswechsel und Zeitsprung führen keine Befehle erneut aus.
  - Prüfung: standard · Wiedergabe ergibt null neue Aktionen · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit angehaltener Spur, reduziertem Bewegungsumfang und Rücksprung zum Ereignis · studio

## Comments

21.12.2026 · 225ea8475 · Graph und Liste verwenden dieselbe Spur. Beim Zeitsprung läuft kein Befehl erneut.

21.12.2026 · Übergabe an den Autopilot. Gleiche Schritt-ID für Liste und Wiedergabe.
