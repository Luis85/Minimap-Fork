# 99: Die Serie überspringt ein Ticket, das der Nutzer eben zurückgeholt hat

**What to build:** Nimmt der Nutzer in einer Serie ein Ticket ab und holt es mit „Rückgängig“ gleich zurück, führt die Serie wieder dorthin. Eine verspätete Meldung „abgenommen“ schiebt sie nicht weiter.

**Type:** bug

**Status:** needs-triage

## Befund

Gefunden bei testarchitektur/113, nachgestellt mit künstlich verzögerten Nachrichten: Trifft die Meldung „abgenommen“ erst nach „Rückgängig“ ein, springt die Serie zum nächsten Ticket und führt das zurückgeholte nicht mehr. Das Ticket selbst steht richtig in der Prüfspalte. Ohne Verzögerung trat es nicht auf.

## Abnahmekriterien

- [ ] Ein Test mit vertauschter Reihenfolge zeigt den Fehler zuerst rot.
- [ ] Nach „Rückgängig“ steht das zurückgeholte Ticket wieder in der Serie und ist das nächste, gleich in welcher Reihenfolge die Meldungen kommen.
- [ ] Zähler und Fortschritt der Serie stimmen danach.
