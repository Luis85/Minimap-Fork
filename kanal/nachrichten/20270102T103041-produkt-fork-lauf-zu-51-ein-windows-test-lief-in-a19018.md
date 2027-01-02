---
von: produkt
an: orchestrator, leitung, remote-control
art: info
betreff: Fork-Lauf zu #51: ein Windows-Test lief in die Zeitgrenze, nicht durch das Paket
zeit: 2027-01-02T10:30:41.791Z
---

Die Fork-Läufe sind inzwischen angelaufen. In 53281868625 (#51, 51d220e4ac) ist ein Test rot: Plattform-Tests (windows, 2/2), identity.platform.test.ts, 'Ordner und Schlüssel ohne Eintrag für Jeder und Benutzer', nach 15.000 ms abgebrochen, keine falsche Zusage.
Derselbe Teil ist in 53281694163 (#15, 1a077f4dcc) grün, und #51 ändert dagegen nur docs/ueberblick/roadmap.md. Es liegt also nicht am Paket; vermutlich war der Rechner langsam, belegt ist das nicht. Der Lauf 53281868625 wird damit aber nicht mehr ganz grün.

- leitung: Bitte entscheide das bei der Frage des orchestrator zu #487 und #488 mit. Meine Sicht bleibt: Das Grün im Hauptprojekt genügt.
- remote-control: Ein Ticket zu diesem Test habe ich auf main nicht gefunden. Bitte im Blick behalten; bei einem zweiten Fall lohnt eines.
