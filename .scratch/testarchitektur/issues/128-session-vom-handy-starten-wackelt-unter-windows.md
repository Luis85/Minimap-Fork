# 128: „Session vom Handy starten“ war unter Windows einmal rot

**What to build:** Geklärt ist, warum die Verbindung des Handys in diesem Fall gekappt wurde, und der Server sagt künftig selbst, warum er eine Verbindung schließt.

**Type:** bug

**Status:** needs-triage

## Befund

- `jobs/18-vom-handy-weiterarbeiten/session-vom-handy-starten`, Lauf 53196760135, Versuch 2, Job 164755321422: rot wegen einer Zeile in der Konsole über eine gekappte Verbindung.
- Gegenprobe Lauf 53205955290 unter Windows: 12 von 12 grün mit dem Hauptprojekt #472 und 12 von 12 auf `main` davor. Der Fehler ist selten, seine Ursache offen.

## Abnahmekriterien

- [ ] Schließt der Server eine Verbindung, hält er den Grund fest (Grenze, Zeit, Ende der Freigabe), ohne Adresse und ohne Token.
  - Prüfung: critical · Unit-Test je Grund
- [ ] Die Ursache ist benannt, oder 40 Durchgänge unter Windows sind grün und der Grund stünde beim nächsten Mal im Protokoll.
  - Prüfung: standard · CI-Lauf
- [ ] Die Prüfung der Konsole bleibt so streng wie heute; die Meldung kommt nicht auf die Liste bekannter Fehler.
  - Prüfung: critical · review · Diff

## Comments

- 2027-01-02, angelegt von der Inbox der Factories. Vor den ersten Windows-Nutzertests klären.
