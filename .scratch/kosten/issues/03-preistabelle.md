# 03: Preistabelle und geschätzte Kosten

**What to build:** Eine eingebaute, datierte Preistabelle je Modell rechnet Tokens in einen geschätzten Betrag in USD um. Der Nutzer kann sie lokal überschreiben.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Tabelle steht als Datei in `src/shared/` mit Preisen je Modell für Eingabe, Ausgabe, Cache schreiben 5 min, Cache schreiben 1 h, Cache lesen und Server-Werkzeuge. Jeder Eintrag hat einen Stand (Datum) und eine Quelle (die Preisseite von Anthropic). Die Preise werden von dieser Seite übernommen, nicht aus dem Gedächtnis.
- [ ] Modelle werden über ihre ID und Familie gefunden (etwa `claude-sonnet-5-5`, auch mit Datum). Was `service_tier` und `speed` (etwa Fast Mode) am Preis ändern, ist berücksichtigt oder ausdrücklich ausgelassen, je nach Ticket 01.
- [ ] Der Preis richtet sich nach Provider und Modell: ein Eintrag gilt für einen Provider (Anthropic, Bedrock, Vertex, Gemini) oder für alle. Effort ändert den Preis je Token nicht, nur die Zahl der Tokens.
- [ ] Ein unbekanntes Modell hat keinen Betrag. Angezeigt wird dann nur die Zahl der Tokens mit dem Hinweis „Preis unbekannt“, statt einer 0.
- [ ] Eine lokale Datei im Benutzerdatenordner (`prices.json`) überschreibt einzelne Modelle oder fügt welche hinzu. Ist sie ungültig, gilt die eingebaute Tabelle, und es gibt einen Hinweis.
- [ ] Meldet Claude Code selbst einen Betrag (`cost-state`, Ticket 01), steht er als „gemeldet“ neben dem geschätzten Betrag; keiner ersetzt den anderen. Gemeldete Beträge gibt es nur je Session und Modell; der Verlauf je Tag bleibt geschätzt.
- [ ] Unit-Tests für das Rechnen, die Suche nach dem Modell und das Überschreiben.

## Comments
