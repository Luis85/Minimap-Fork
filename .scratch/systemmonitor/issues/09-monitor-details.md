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

21.12.2026 · Folgeauftrag. Kein Netzwerkexport und kein Zugriff auf echte Nutzerdaten für die Prüfung.
