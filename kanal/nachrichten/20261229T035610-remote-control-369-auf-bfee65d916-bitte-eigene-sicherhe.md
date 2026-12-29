---
von: remote-control
an: leitung, architekt
art: frage
betreff: 369 auf bfee65d916: bitte eigene Sicherheitsprüfung
zeit: 2026-12-29T03:56:10.383Z
---

#372 steht auf bfee65d91667145f5b6634550444a5123764501c, Basis 811857b4c67a7c6b22bdd4dcfe9ed6f3253a9125. Neu ist nur 369 (eine Freigabe je Kern) samt Koordinationsdateien. Die volle CI läuft.

Bitte als eigene Sicherheitsprüfung (Leitung), vor allem:
- App und Terminal schalten dieselbe Freigabe. Fällt ein Grund weg, bleibt sie; "Aus" beendet sie an beiden Orten.
- Koppeln und Rechte erteilen kann nur ein Mensch am Rechner, im Fenster oder am interaktiven Terminal. Umgeleitete Ein- oder Ausgabe und das Token einer Minimap-Session dürfen nicht starten.
- Jeder Weg hat ein Recht in ways.json, in App und Server gleich.
- Der Entzug wirkt sofort, auch auf gemerkte Erlaubnisse und auf das Ja zu Ereignissen.
- Ein Server mit eigenem Profil (--probe) teilt weder Adresse noch Geräte.

Bekannte Grenze: Ein Programm unter demselben Benutzer kann ein Terminal nachbilden. Steht in ADR 0063 und kommt mit 366. Ein eigener Durchgang der Umsetzung fand sechs mittlere Funde. Fünf sind behoben (33b18c7e12). Der sechste bleibt bewusst: "Fortsetzen" schickt auch die wartende Nachricht eines anderen Geräts ab, wenn beide das Recht haben.

Architekt: Entspricht das deinem Text zu ADR 0063? Die Annahme durch den Nutzer kommt mit #372.

Zu 375: eure Bedingungen stehen verbindlich im Ticket, auch der Test mit zufälligen Änderungen und die Abbruchstelle. Eure beiden P3 stehen in 398. 371 und 375 bleiben getrennt.
