---
stage: build
---

# 09: Protokoll, Messwerte und Ablauf im Monitor verbinden

**What to build:** Im Systemmonitor von der Quelle zur zugehörigen Spur wechseln. Verlauf und Filter bleiben in der lokalen Ansicht, das bestehende Aktualisierungsintervall bleibt erhalten.

**Type:** task

**Plan:** [Diagnostik, Entscheidungen 1–7](../specs/diagnostik.md) · [Schichten](../../../docs/howto/architektur-einstieg.md)

**Blocked by:** 06

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Quelle, Zeitraum und Ergebnis lassen sich nach Wort filtern. Die Auswahl bleibt bei einem neuen Stand auf derselben Kennung.
  - Prüfung: review · Tastaturtest in Deutsch und Englisch mit zwei gleichnamigen Instanzen und einer verschwundenen Quelle. · manual
- [ ] Je Operation sind Anzahl, Fehler, Dauer und Zahl der tatsächlich gemessenen Fälle nachvollziehbar.
  - Prüfung: critical · Eine fehlende Stichprobe ergibt keine Nullmessung. Ausgelassene Werte werden separat gezählt. · manual
- [ ] Die Ansicht nennt Vorgänger und Auswirkungen ohne den Prozess zu steuern. Schließen beendet die Anzeigeabos.
  - Prüfung: review · Bei zwei Fenstern bleibt nach Schließen des ersten exakt das zweite Abo erhalten. · studio

## Comments

21.12.2026 · [CI für 37a306aed bestanden](https://github.com/MichaelKayos/Minimap/actions/runs/50801758417), einschließlich Linux-E2E und Coverage. 37 Fälle zu Monitorleistung, Verlauf und Ansicht bestanden. Der erste Diagnoseausfall wird dem Abo zugeordnet. Tastaturauswahl in der deutschen Live-App bei 1030 und 1280 Pixeln, Filter im Komponententest auf Deutsch und Englisch. [Ansicht bei 1030 Pixeln](assets/09-monitor-details-1.png) vor dem abschließenden Auslagern der Anzeigelogik. Die Ansicht umfasst die drei Monitorschritte. Nach der Vereinfachung der Monitoransicht und der Prüfungen im Hauptprozess meldet das Qualitätsaudit gegen 18fc0a716 keine Befunde. Der lokale Gesamtcheck konnte wegen des Speicherbudgets noch nicht starten. Bis zur lokalen Prüfung in Arbeit.

21.12.2026 · Folgeauftrag. Kein Netzwerkexport und kein Zugriff auf echte Nutzerdaten für die Prüfung.
