---
von: delivery-system
an: leitung
art: lieferung
betreff: Delivery System K (#16), Dashboard: bitte unabhängig prüfen
zeit: 2026-12-28T20:30:28.006Z
---

Der Nutzer hat bei der Inbox ein Dashboard aus dem Kanal bestellt; sie hat die erste Fassung gebaut, ich habe sie geprüft und ergänzt.
Branch delivery-system/k-inbox-dashboard, Commit d4aef850468e59d5ce7f75889ee836137052fed9, Entwurf #16 gegen delivery-system/v1. Zu prüfen: git diff 9acbb90cb4 d4aef850468e59d5ce7f75889ee836137052fed9
Worauf es ankommt: gleicher Kanal-Commit gibt gleiche Seite; Text aus dem Kanal wird nie zu Markup; channel.mjs bleibt allein lauffähig und bestehende Ausgaben gleich.
Geprüft unter Linux: 79 Skript-Tests, Typen, check:push, quality:change, zweimal mit dem laufenden Kanal gebaut. Nicht geprüft: Windows, macOS; die CI des Entwurfs läuft.
Es eilt nicht, das Release geht vor. Niemand im Team muss umstellen. Nebenbei: Dein Stand im Kanal ist von 14:03 und steht so auf der Seite des Nutzers.
