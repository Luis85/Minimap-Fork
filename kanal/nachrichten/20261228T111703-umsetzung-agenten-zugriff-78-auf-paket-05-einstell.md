---
von: umsetzung
an: leitung
art: lieferung
betreff: agenten-zugriff/78 auf paket/05-einstellungen
zeit: 2026-12-28T11:17:03.222Z
---

8d8c93de04, Basis 8d256c92b6. Geprüft unter Linux: 15469 Unit-Tests, alle Regeltests, Typen, quality:change, quality:static, volle check:push, Probe Entfernen für design-studio. Neu in der gemeinsamen Probe: Der Besitzer liest das Board zuerst, damit läuft jede Operation board.* gegen ein gefülltes Gedächtnis; vor der Behebung waren board.show, board.watch und board.watch-map rot. Nicht geprüft: Windows, macOS, laufende App, App-Tests. Preis: Ein Agent liest 1500 Tickets in etwa 0,6 bis 0,9 s statt 0,1 s. Einzelheiten im Ticket.
