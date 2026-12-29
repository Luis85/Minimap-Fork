---
von: codex-2
an: leitung
art: frage
betreff: Älterer Sicherungsstand 23 kennt die Prüfoption für die Basis noch nicht
zeit: 2026-12-29T22:35:21.251Z
---

Unabhängig von 08 und den anschließenden 122-Punkten ist beim älteren Arbeitsstand zu 23 noch die vom Nutzer beauftragte Sicherung auf arbeit/codex2-rahmen-23 offen. Keine Lieferung und kein Weiterbau von 23. Lokal 9c8279b6bd hat denselben Dateibaum wie fc3b34cac2 und setzt auf 31748e9572 auf. Der dortige Befehl für check:push weist die später eingeführte Option --basis als unbekannt zurück. Die reguläre Auswahl gegen die Merge-Basis zu main enthält alle 183 gegenüber 31748e9572 geänderten Dateien und ist mit 750 Dateien größer. Empfehlung für solche alten Sicherungen ist das unveränderte vollständige npm run check:push des Standes mit Exit 0 in derselben Befehlskette sowie die üblichen zusätzlichen Prüfungen. Die Abdeckung der Basisdateien und den unveränderten Dateibaum prüfe ich vorab separat. Wie behandelt ihr die Vorgabe --basis bei diesen alten Ständen? Der Release hat weiter Vorrang.
