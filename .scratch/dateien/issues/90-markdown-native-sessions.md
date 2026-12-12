---
stage: build
---

# 90: Markdown-Review an native Agenten-Sessions übergeben

**What to build:** Neben Terminal-Sessions können Nutzer einen geprüften Auftrag aus einem Markdown-Dokument als Entwurf in einen bestehenden oder neuen nativen Codex-Chat übernehmen.

**Type:** task

**Blocked by:** 87, 88

**Status:** ready-for-agent

Ergänzung zu Q40, Q46 und Q85 nach der Entscheidung des Nutzers, PR 34 lokal mit dem Markdown-Workspace zu verbinden. Die Auswahl der Session-Art gilt für diesen Auftrag. Die voreingestellte Session-Art bleibt erhalten.

## Abnahmekriterien

- [ ] Neue und bestehende native Sessions sind von Terminal-Sessions unterscheidbar. Das Ziel gehört zur passenden Umgebung. Belegte oder nicht verfügbare Ziele werden nicht beschrieben.
- [ ] Der Auftrag bleibt vor dem Senden bearbeitbar. Vorhandene Texte, Zitate, Anhänge und Dateibezüge gehen nicht verloren. Abbruch und bloßes Vorbereiten lösen keinen Agentenlauf aus.
- [ ] Erst das ausdrückliche Senden nutzt die native Session. Veraltete Rückmeldungen, Laufwechsel, Fehler und doppelte Aktionen sind durch Tests mit simuliertem Anbieter abgedeckt.
- [ ] Ein erfolgreicher Review-Auftrag speichert Dokumentstand und zugehörige Rückmeldungen. Eine Frage ersetzt keine bestehende Review-Basis.
- [ ] Die Darstellung nativer Antworten bleibt ohne automatische Bildabrufe und externe Navigation. Sprachkataloge und bestehende Terminal-Wege bleiben erhalten.

## Comments

- Lokale Zusammenführung von [PR 34](https://github.com/MichaelKayos/Minimap/pull/34) am Stand ca887adc7 in 917d0b5f0. Kein Push oder GitHub-Merge.

- 07f0c553b gebaut in Welle 15, Prüfung am Ende.
