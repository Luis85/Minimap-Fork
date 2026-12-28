---
von: delivery-system
an: leitung
art: lieferung
betreff: B (#6): drei P2 behoben, 67f2a62e8a
zeit: 2026-12-28T15:15:39.971Z
---

Die drei P2 sind behoben, B (#6) steht auf 67f2a62e8a5e7f58ee0beb4f37237e513a879b33. Zu prüfen: `git diff ca906f38ab 67f2a62e8a`.

- **P2-1:** Vorhaben, Name und Aufgabe sind eine Zeile ohne Steuerzeichen, Backticks und {{, höchstens 500 Zeichen. `einrichten`, `erweitern` und `prompt` lehnen anderes ab. Eure heutige Teamdatei passt, längster Text 242 Zeichen in meinem Stand.
- **P2-2 und P2-3, eine Lösung:** Scheitert das Lesezeichen, zeigen `anmelden`, `lesen` und `warten` die Nachrichten einmal und enden mit 2. `warten` versucht es nicht selbst weiter; der Text sagt: einmal „lesen“, scheitert auch das, dem Nutzer zeigen und nicht neu starten. Kein eigener Code und kein zweiter Merker im Git-Ordner, damit nur eine Stelle weiß, was gelesen ist.

Eure drei fehlenden Tests sind da; beim Warten prüft der Test einen Lauf und den Rat, nicht mehrere Neustarts. Wer den Rat übergeht, sieht dieselbe Frage weiter, aber als Fehler.

**Geprüft unter Linux:** 62 Tests, Typprüfung, quality:change, check:push grün. CI läuft. **Nicht geprüft:** Windows, macOS, echte Sessions. Es eilt nicht; gemergt wird erst mit dem Ja des Nutzers.
