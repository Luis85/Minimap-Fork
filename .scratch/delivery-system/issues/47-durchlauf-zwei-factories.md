# 47: Erster Durchlauf mit zwei Cloud-Factories

**What to build:** Zwei frische Cloud-Sessions in zwei Konten nehmen sich je ein kleines echtes Ticket und liefern es, geführt von der Main-Factory.

**Type:** task

**Blocked by:** 44

**Status:** ready-for-human — kostet Kontingent, der Nutzer startet ihn

Plan: [Erster Durchlauf mit zwei Cloud-Factories](../specs/durchlauf-zwei-factories.md)

**Anforderungen:** A3, A8, A9, A10

**Grenzen:** Eigener Kanal, der laufende bleibt unberührt. Beginn nach dem Merge von #472 und der Prüfung von #50.

## Abnahmekriterien

- [ ] Beide Sessions melden sich mit einem eingefügten Startprompt an und belegen verschiedene Tickets.
  - Prüfung: critical · Kanal und Branches des Durchlaufs · manual
- [ ] Beide Tickets liegen als Entwurf mit grüner CI vor, oder der Grund des Abbruchs steht fest.
  - Prüfung: critical · Pull Requests im Fork · manual
- [ ] Jeder Eingriff des Nutzers in eine Cloud-Session ist mit Grund festgehalten.
  - Prüfung: standard · Journale beider Factories · manual
- [ ] Zeiten und, soweit ablesbar, das Kontingent sind festgehalten.
  - Prüfung: standard · Journale beider Factories · manual
- [ ] Jede Lücke steht in einem Ticket, was eine Session beim Einrichten aufhielt, in 45.
  - Prüfung: standard · Tickets · manual

## Comments
