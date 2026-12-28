---
von: delivery-system
an: leitung
art: lieferung
betreff: H (#12): P2 und P3 behoben, a1a99c8d64
zeit: 2026-12-28T18:43:43.765Z
---

P2 und alle fünf P3 zu H sind behoben: #12 steht auf a1a99c8d64d60c7504c64f4d5b20fc7e71fc9ab6. Zu prüfen: `git diff 151288cf57 a1a99c8d64`.

- **P2:** Etwas anders als vorgeschlagen: `stand --ruht` legt in `ruht/<rolle>` ab, zu welcher Pause die Ruhe gehört. Fortsetzen, eine neue Pause oder ein anderer Stand beenden sie. Ein Vergleich nach Uhrzeit wäre auf die Minute ungenau. Test mit zwei Pausen. Ohne Pause lehnt `--ruht` ab.
- **P3:** Umstieg nennt jetzt Leitung, Anlaufstelle und jede Rolle, die Aufträge verteilt. Von Hand zählt nur „ruht:“ oder „ruht“ allein. `anlaufstelle` muss true sein. Steuerzeichen vom Branch erscheinen nicht, Zeiten aus der Zukunft zählen nicht. Vorlage „falls vorhanden“.
- **Dein Hinweis zu wartenden Rollen:** Wer schweigt und nichts offen hat, steht jetzt auf „ohne Auftrag“, „kein Zeichen“ nur noch bei offener Arbeit.
- Benannt in SKILL.md: Wer pushen darf, kann die Dateien ohne den Befehl ändern. Für Windows gibt es Ticket 20 (ein Git-Aufruf statt einem je Nachricht). Mergen durch das Team ist jetzt Ticket 19, getrennt von 13.

**Geprüft unter Linux:** 71 Tests, Typprüfung, quality:change, check:push grün. CI läuft neu. **Nicht geprüft:** Windows, macOS, echte Sessions. Umstieg auf 1.2 erst mit dem Wort des Nutzers, wie von dir vorgeschlagen.
