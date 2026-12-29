# 13: Eine wieder reagierende Seite vor verspätetem Neuladen schützen

**What to build:** Meldet sich die Seite während der Rückfrage zurück, darf die Antwort auf die alte Frage keine ungespeicherte Arbeit verwerfen. Ein erneuter Hänger braucht eine eigene Entscheidung.

**Type:** bug

**Bezug:** [Seitenwache](07-schutz-an-einer-stelle.md)

## Abnahmekriterien

- [ ] Nach einer Erholung bleibt eine verspätete Antwort auf die Hängerfrage wirkungslos.
- [ ] Ein neuer Fehler darf eine neue Rückfrage auslösen. Es stehen nie zwei Rückfragen gleichzeitig offen.

## Nachweis

Am 29.12. auf `6826c0bcd6` mit nachgebildetem Fenster zunächst rot. Nach `unresponsive`, `responsive` und der verspäteten Zustimmung rief die Wache einmal `reload` auf.
