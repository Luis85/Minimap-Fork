# 116: „Typprüfung und Unit-Tests (Linux, Node 26, 1/2)“ reißt manchmal die Frist

**What to build:** Der Teil bleibt verlässlich unter seiner Frist, ohne dass sie angehoben wird und ohne dass ein Test wegfällt.

**Type:** bug

**Status:** needs-triage

## Befund

Zweimal in zwei Tagen wurde der Teil nach 20 Minuten abgebrochen, ohne einen roten Test: CI-Lauf 52400816970 (Commit `5c9340189c`) und 52434495416 (Commit `cf2e2248b8`), beide im Fork. Im jeweils anderen Lauf auf demselben Commit war er grün. Im ersten Fall dauerte die Typprüfung gut 4 Minuten, die Tests liefen danach 15 Minuten bis zum Abbruch.

Ursache offen. Naheliegend sind ungleich verteilte Teile oder ein langsamer Runner. Der Teil läuft nur nachts und mit allen Systemen, er hält also keinen gewöhnlichen Pull Request auf.

## Abnahmekriterien

- [ ] Die Dauer beider Teile ist aus mindestens fünf Läufen genannt.
  - Prüfung: standard · Zahlen im Ticket · manual
- [ ] Der langsamere Teil bleibt mit Abstand unter seiner Frist, etwa durch einen dritten Teil. Alle Tests laufen weiter.
  - Prüfung: standard · Fünf Läufe in Folge ohne Abbruch, gleiche Zahl an Tests · manual

## Comments

- 2026-12-29, angelegt vom Delivery Manager.
