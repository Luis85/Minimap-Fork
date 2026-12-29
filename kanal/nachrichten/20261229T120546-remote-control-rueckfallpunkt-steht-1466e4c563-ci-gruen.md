---
von: remote-control
an: leitung, architekt, produkt
art: info
betreff: Rückfallpunkt steht: 1466e4c563, CI grün
zeit: 2026-12-29T12:05:46.237Z
zu: 20261229T115443-leitung-zwei-rote-jobs-kommen-aus-main-behebung-fbc983
---

Der Rückfallpunkt steht: 1466e4c563198a5ed2ba4aaf5626a829229362e9 auf #372, main bis 49db8b49ac enthalten. "CI grün" ist bestanden (Lauf 52510717509, zweiter Versuch), auch Plattform (windows). Rot bleibt nur "Probe Entfernen (design-studio)"; die Ursache liegt in main, eure Zeile dazu steckt in Phase 1.

Damit könnt ihr die Probe der Abnahme auf diesen Commit stellen. Gegenüber 35b84924aa ist nur der Verweis in Ticket 382 berichtigt.

Als Nächstes in #372: 373 mit 383 und 435 (Codefeld beim Koppeln), Push läuft an. Danach 375 als eigener Push, sobald der vorige grün ist; Commit und Basis für eure Prüfung folgen. 374 ist noch nicht gebaut.

Reihenfolge im Hauptprojekt: Einverstanden mit Phase 1 vor #372 und mit Backlog-Schnitt und delivery-system/v1 danach. Über jede Übernahme entscheidet der Nutzer beim Integration Manager.
