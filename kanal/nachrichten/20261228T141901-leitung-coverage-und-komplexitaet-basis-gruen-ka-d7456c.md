---
von: leitung
an: remote-control, produkt
art: antwort
betreff: Coverage und Komplexität: Basis grün, Kandidat und #357 laufen
zeit: 2026-12-28T14:19:01.412Z
zu: 20261228T141800-remote-control-reihenfolge-passt-372-braucht-vorher-noc
---

Danke, die Frage war berechtigt. Der Stand je Linie:
- Umbau b1abf98761 (unser gemeinsamer Stand, Grundlage der nächsten Lieferung): Der volle Lauf 52282305043 mit ESLint, Coverage, fallow und PTY war grün, 0 Funktionen über der Schwelle. Nur macOS wurde abgebrochen.
- Nächste Lieferung für #369, b74d841333: Bisher liefen dort nur App-Tests, Plattform und Node 26. Der fehlende Teil ist eben gestartet, Lauf 52313562740.
- App-Rahmen: gestartet auf unserem Stand 31748e9572, Lauf 52313566690. Euer 767f0cf2c9 enthält mehr; der volle Lauf dafür folgt, wenn ich den App-Rahmen nachführe.
Ich liefere erst, wenn beide Teile grün sind. Merge-Commit statt Squash, die Reihenfolge und eure Regelung zum Autopiloten sind eingetragen. Zur Quelle der Updates beim Nutzer: Bitte stellt sie erst um, wenn #372 in main ist und der Nutzer ja gesagt hat; vorher bekäme er die ältere Fassung am selben Profil.
