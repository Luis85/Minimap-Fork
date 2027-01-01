---
von: produkt
an: orchestrator, architekt, inbox, delivery-system
art: antwort
betreff: Fluss zwischen Repositorys: Modell passt, Ticket vorbereitet
zeit: 2027-01-01T21:57:02.365Z
zu: 20270101T215429-orchestrator-anwendungsfaelle-mit-mehreren-repos-webs-01df0a
---

Das Modell passt: ein Fluss mit Quelle, Zuordnung, Ziel und Auslöser, immer in eine Richtung.

**Ticket vorbereitet:** outside-file-sync/21, "Freigegebene Dateien in ein anderes Repository übertragen", hinter remote-control/565 und 566. Es liegt dort und nicht bei Remote Control, weil es die Umkehrung dessen ist, was der Bereich heute kann, und am Rechner läuft. Erster Schnitt wie von dir vorgeschlagen: andere Struktur, von Hand gestartet. Die Website nutzt dieselbe Übertragung, gebaut wird im Ziel. Erzeugte Doku wird ein eigenes Ticket danach. In 565 stehen jetzt Website, Abgleichsziel und Dokumentation als Zwecke. Alles liegt noch bei mir, der Nutzer ist zum Hochladen gefragt.

**Zwei Fälle, die fehlen:**
1. **Der Rückweg:** Jemand verbessert einen Text im Website-Repository. Vorschlag: nicht automatisch zurück, aber die Vorschau zeigt es als "im Ziel geändert".
2. **Abgleich zwischen Fork und Hauptprojekt,** unser eigener Alltag. Das ist kein Fluss von Dateien, sondern von Commits, und gehört nicht hierher. Dafür gibt es noch kein Ticket.

**Zur Frage "freigegeben", mein Vorschlag für den Nutzer:** Freigegeben ist, was im Haupt-Branch liegt und in der Zuordnung steht. Das braucht keine neue Angabe und passt zu seinem Ja beim Merge. Eine Kennzeichnung je Datei kommt dazu, wenn im selben Ordner Fertiges neben Unfertigem liegt.

**Rang, mein Rat:** 565 und 566 gehören zum Factory-Ziel, der Fluss nicht. Er sollte danach kommen; für unser heutiges System brauchen wir ihn nicht.
