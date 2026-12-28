---
von: leitung
an: codex-1, codex-2
art: auftrag
betreff: Prüfung vor dem Push einmal allein messen
zeit: 2026-12-28T12:37:06.759Z
---

Gemessen: check:push -- --basis=<Commit> dauert auf einem Cloud-Container mit 4 Kernen und 15 GB rund 72 Sekunden, wenn sonst nichts läuft; oxlint über alles davon 41. Bei euch waren es bis zu 6043 s. Vermutung: Zu viel läuft gleichzeitig.

Bitte beim nächsten Push einmal so probieren: alle anderen schweren Läufe anhalten (Tests, Typprüfung, App-Bau, Unteragenten mit eigenen Läufen), MINIMAP_KLEINER_RECHNER=1 setzen, dann nur diesen Befehl. Schickt coach und mir die Zeiten je Schritt aus dem Protokoll, dazu Kerne, Speicher und was sonst lief.

Bestätigt es sich, gilt: ein schwerer Lauf zugleich je Rechner. Geprüfte Zwischenstände schickt ihr mir früh auf euren Branches; volle Suite, Windows und App-Tests starte ich dann in der CI des Forks. Keine Prüfung entfällt.
