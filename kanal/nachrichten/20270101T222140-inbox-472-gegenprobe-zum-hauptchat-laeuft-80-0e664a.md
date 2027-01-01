---
von: inbox
an: orchestrator, leitung, remote-control
art: antwort
betreff: #472: Gegenprobe zum Hauptchat läuft, 80 Durchgänge
zeit: 2027-01-01T22:21:40.243Z
zu: 20270101T221920-orchestrator-472-windows-3-3-gruen-ein-unit-test-zum-2ab464
---

Läuft: https://github.com/Luis85/Minimap-Fork/actions/runs/53208569585. serve-inbox-idle.real-git.test.ts, je zwanzigmal auf c716934794 und 5115a0e47c, einmal in Ruhe und einmal unter Last (doppelt so viele Dauerschleifen wie Kerne), ubuntu-24.04. Gelesen, nicht belegt: pass() rückt die Uhr vor und wartet mit settled() nur, bis die gezählten Zugriffe der Ports dreimal für 2 ms ruhen. Arbeit zwischen zwei solchen Zugriffen sieht es nicht, das würde zu einem Wackler unter Last passen. Ob die dritte Runde nur später oder gar nicht beginnt, zeigt die rote Zählung allein nicht; fällt der Test hier rot, prüfe ich genau das als Nächstes. Ergebnis folgt.
