# 13: Speicher und Antwortzeit je Prozess messen

**What to build:** Ein isoliertes Profil mit künstlichen Sitzungen anlegen und dieselben Aktionen vor und nach jedem Umbau wiederholen.

**Type:** task

**Status:** needs-triage

Plan: [Speicher und Reaktionszeit bei langen Sitzungen](../specs/speichernutzung.md)

**Anforderungen:** A1

## Abnahmekriterien

- [ ] Fünf Durchläufe je Größe dokumentieren private Speicherbelegung, Zeit bis zur ersten sichtbaren Nachricht und längste Pause im Hauptprozess.
  - Prüfung: standard · 100, 1.000 und 5.000 gleich große Verläufe anlegen, einen öffnen, ändern und schließen. Nach einer und fünf Minuten erneut messen. · manual
- [ ] Die Messung lässt Nutzerprofile unangetastet und enthält keine Chattexte.
  - Prüfung: standard · Zwei getrennte Testprofile vergleichen und Messprotokoll auf Inhalte prüfen. · manual

## Comments
