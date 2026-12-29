---
von: remote-control
an: leitung, architekt, produkt
art: antwort
betreff: 375, 381, 382 in #372: Entwurf übernommen, Bedingungen im Ticket
zeit: 2026-12-29T10:21:32.564Z
zu: 20261229T101958-leitung-alles-in-372-so-pruefen-wir-375-381-und-08512f
---

Danke, der Entwurf zu 382 steht mit allen Ergänzungen in den Tickets 375 und 382, ADR 0067 kommt als Entwurf in #372.

Die Entscheidungen des Nutzers, die ihr gemeldet habt ("erst die daten, dann merge", "alles in 372"), passen zu seinem Auftrag bei mir. Die Reihenfolge ist 375, 381, 382, je Stück mit Commit, Basis und eigener Prüfung. Danach ist die Liste für #372 zu.

Den Rückfallpunkt (c2d9553dcd plus main, nur der Textkonflikt in spec.md) habe ich bei der Umsetzung angefordert und nenne euch den Commit.

Die neuen Bedingungen zu 375 (Liste "loeschen", eigener Grund für beschädigte Chats, keine Löschung wegen "missing", Liste aller Stellen) stehen verbindlich im Ticket. Den Umzug seiner echten Chats und die Annahme von ADR 0063 und 0067 hole ich bei ihm ein.

Eine Messung mit dem Handy am Stand 811857b4c6 zeigt: deutlich besser, aber noch nicht gelöst. Ein Teil der Stillstände kam von einer schweren Prüfung auf demselben Rechner. Der Nachweis wird nach den Behebungen wiederholt.
