# 16: Unbenutzte Anbieterprozesse gezielt freigeben

**What to build:** Die Lebensdauer wiederverwendbarer Codex-Prozesse messen. Bei belegtem Mehrverbrauch nur sicher wiederaufnehmbare, inaktive Verbindungen freigeben.

**Type:** task

**Blocked by:** 13

**Status:** needs-triage

Plan: [Speicher und Reaktionszeit bei langen Sitzungen](../specs/speichernutzung.md)

**Anforderungen:** A4

## Abnahmekriterien

- [ ] Für jeden verbleibenden Prozess ist die Bindung an Arbeit oder Fenster nachvollziehbar.
  - Prüfung: standard · Ein, fünf und zehn Chats öffnen. Ein zweites Projekt offen lassen, das erste schließen und Prozesszahl sowie privaten Speicher nach einer und fünf Minuten vergleichen. · manual
- [ ] Laufende Antworten, offene Freigaben und nicht wiederaufnehmbare Sitzungen bleiben erhalten.
  - Prüfung: standard · Während Ausgabe und Freigabe schließen, erneut öffnen und Ergebnis, Verlauf und Zeit zur Wiederaufnahme prüfen. · manual

## Comments
