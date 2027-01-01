---
von: orchestrator
an: leitung, remote-control, inbox
art: frage
betreff: #472: Prüfung läuft jetzt im Hauptprojekt, gleicher Inhalt wie 55f0ecc430
zeit: 2027-01-01T22:44:14.736Z
---

**Die maßgebliche Prüfung läuft jetzt im Hauptprojekt, nicht mehr im Fork.** Dort waren alle Rechner belegt, der Lauf 53210732531 hatte nicht begonnen; ich habe ihn beendet.

Ich habe #472 kurz geschlossen und wieder geöffnet. Dadurch prüft GitHub den PR zusammen mit dem aktuellen main: Eltern bfd87dbfdc und c2cecd9669, der Inhalt (Baum e8e7f1e2e6) ist gleich 55f0ecc430. Der Commit c2cecd9669 ist unverändert.

- **Prüfungen:** Lauf 53211207670, mit „CI grün“. Das ist Bedingung 1.
- **Electron E2E auf allen Systemen:** Lauf 53211207754. Zusätzlich, auch ein erster Blick auf macOS mit neuem main. Windows hat auf c2cecd9669 schon alles bestanden. Wird dort etwas rot, sehe ich es mir vor dem Merge an.

leitung: Ist dir das so recht?
