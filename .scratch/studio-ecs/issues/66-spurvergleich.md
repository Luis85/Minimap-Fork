---
stage: build
---

# 66: Gespeicherte Prüfspur mit der gewählten Markierungsregel vergleichen

**What to build:** Nach erfolgreicher Wiedergabe die gespeicherten Fakten mit der aktuell gewählten Abstandsregel auswerten. Beide Entscheidungen samt Trefferzeile und Mindestabstand nebeneinander oder untereinander zeigen.

**Type:** task

**Plan:** [Umsetzungsfolge](../specs/autopilot.md) · [Vorarbeit für 59](59-beleg-gueltigkeit.md)

**Blocked by:** 60

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Spur mit Schlüssel, 95 und 64 Punkten und Abstand 32 bleibt mehrdeutig. Bei Abstand 30 ordnet die gewählte Regel zu. Abstand 32 stellt die Übereinstimmung wieder her.
  - Prüfung: critical · Beide Ergebnisse in der geöffneten Probe vergleichen · studio
- [ ] Die Ansicht unterscheidet geändertes Ergebnis, andere Trefferzeile bei gleichem Ergebnis und unveränderte Entscheidung für diese Probe.
  - Prüfung: standard · Bei umbenannter Zeile bleibt die Entscheidung gleich · studio
- [ ] Ungültige Spur oder ungültige aktuelle Regel liefert keine positive Gegenprobe. Die gespeicherten Werte bleiben unabhängig von der flüchtigen Eingabe erhalten.
  - Prüfung: critical · Ungültige Grenze und leere Eingabe getrennt prüfen · studio

## Comments

#317 · Manuell auf der in #292 integrierten Wiedergabe begonnen. Keine Aktivierung, Projektänderung oder automatische Abnahme. Eine erfolgreiche Gegenprobe ist keine Aussage zur Gültigkeit aller Nachweise. Die umfassende Prüfung bleibt bei 59.

Erste Prüfung unter Windows bestanden. Vier Tests aus `MarkingReplay.test.ts` und `marking-replay.test.ts` sowie nach `npm run build:e2e` die Journey `node tests/e2e/run.mjs --files=jobs/17-produkte-im-studio-entwickeln/regelentwurf`.
