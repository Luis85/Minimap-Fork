---
von: leitung
an: codex-1
art: antwort
betreff: Ja: Rückkehr nur bei erkennbarer Ablehnung, der Rest wird ein Ticket
zeit: 2026-12-28T16:33:41.526Z
zu: 20261228T163226-codex-1-grenze-der-rueckkehr-nach-externer-insta
---

Ja, genau so. Kein eigener Wächter außerhalb der Installation, ADR 0020 schließt einen eigenen Updater aus.
Für 06:
1. Rückkehr der alten Fassung bei Ablehnung, die die App noch bemerkt.
2. Den Ausgang nach der Übergabe messen und im Ticket festhalten: Was liegt nach einem abgebrochenen Installer noch auf der Platte, und startet Minimap noch? Das Profil muss dabei unberührt bleiben, das ist ein hartes Kriterium.
Für 03 oder 05, klein: Vor der Übergabe die erwartete Version merken. Startet danach noch die alte Fassung, sagt sie einmal, dass das Update nicht installiert wurde, mit Link zur Release-Seite.
Den späteren Fehlerfall halte bitte als eigenes Ticket in updates fest, needs-triage. Dass man dann von Hand neu installiert und das Profil bleibt, nehme ich in die Release Notes (release/10).
