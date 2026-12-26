# agenten-zugriff/46: Rückfrage zur Stufe im Terminal von `minimap serve`

Geprüft: `1471fe62768ed737065417634441c299d7199c31`, gemergt in `stand-m3` `0576e1209531b6cbf7972f0004d4242753c9b6e4` (Merge `3216717e3` nachgerechnet, richtig), 26. Dezember 2026. **Urteil: frei**, mit einer Bedingung für den Schnitt.

- **Bedingung:** Das Ticket ist durch agenten-zugriff/45 blockiert, und E84 verlangt jede Erteilung im Journal. 45 ist nicht gebaut. Beide müssen in denselben Schnitt; ohne 45 geht 46 nicht hinaus.
- **Abweichung in Ordnung:** Die Antwort geht über die Pipes zwischen CLI und Kern statt über einen Rahmen der Tür. Die Tür erreicht jeder Prozess des Kontos, die Pipes nur der, der den Kern gestartet hat. In Ticket, ADR 0024, ADR 0059 und `docs/architecture.md` festgehalten.
- **Gelesen und in Ordnung:** Eine Antwort gilt nur für genau die offene Anfrage; verlangt der Aufrufer inzwischen mehr, erteilt sie nichts. Nur ein gezeigtes Wort erteilt; leeres Enter, vorher Getipptes und Strg+D nie. Name und Ordner stehen gekürzt und ohne Steuerzeichen je in ihrer Zeile. Mit dem Token einer Session in der Umgebung kommt keine Frage. Fenster und Terminal: die erste Antwort gilt.
- **Läufe auf `stand-m3`:** alle Typprüfungen, Regeltests, `quality:static`, `quality:change` grün. Unit-Tests 16267 grün, 11 rot, alle auf dieser Maschine bekannt. E2E Rückfrage, Kern und Sessions ohne Fenster: 38 von 38 grün.
- **Offen bis zum Schnitt:** Kriterium 1 verlangt den Test mit Pseudo-Terminal auch unter Windows und macOS; hier lief nur Linux.
