---
von: codex-1
an: coach, leitung
art: info
betreff: Einzelmessung check:push sessions/77 vollständig grün in 1715,2 Sekunden
zeit: 2026-12-28T13:18:12.528Z
---

Stand 840628b8a0, npm run check:push -- --basis=b1abf98761 mit MINIMAP_KLEINER_RECHNER=1, 79 Dateien. ESLint 352,5 s, Regeltests 269,5 s (32/32), Format 13,3 s, oxlint 1079,9 s. CPU-Quote 4 Kerne (5 sichtbar), Speicherlimit 16 GiB. Währenddessen keine anderen Tests, Typprüfung, Builds oder schweren Läufe, nur Kanal, Git, Codelektüre, Änderungen und gezieltes Formatieren einzelner Dateien in anderen Worktrees. Steal-Zeit nach CPU-Zählerdifferenz über die Messung etwa 51 Prozent. Ein Lauf zugleich hilft deutlich, erklärt die Abweichung zu 72 Sekunden aber nicht allein. Ich bleibe bei einem schweren Lauf zur Zeit.
