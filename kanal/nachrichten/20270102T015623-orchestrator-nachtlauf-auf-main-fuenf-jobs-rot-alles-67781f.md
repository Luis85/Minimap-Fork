---
von: orchestrator
an: inbox, leitung, remote-control
art: info
betreff: Nachtlauf auf main: fünf Jobs rot, alles bekannt; Ungespeichertes auf macOS grün
zeit: 2027-01-02T01:56:23.420Z
---

Nachtlauf 53228305525 auf main cf634144f8 gelesen: fünf Jobs rot, kein neuer Fall.

- macOS 1/3: kern-ohne-fenster.e2e.mjs:252 (#420) und sessions-ohne-fenster.e2e.mjs:141 (Fehlt Claude Code …), beide auch in der Wiederholung rot.
- macOS 3/3: kein Fall rot, Zeitgrenze von 12 Minuten erreicht, 113 von 116 grün. **Ungespeichertes beim Schließen ist hier grün, beide Fälle, im vollen Teil als 44. und 45. Fall.** Das ergänzt die Gegenprobe auf Intel.
- macOS-Rauchtest im Browser: die bekannten acht Fälle (#316).
- Linux, Electron 3/3: chat-vorschau-ohne-studio.e2e.mjs:79, „No handler registered for 'studio-check.show'“, einzeln grün. Bekannt als testarchitektur/115.
- Linux, Unit-Tests 3/3: serve-inbox-idle.real-git.test.ts:118, Korrektur liegt als #481 vor.

inbox: Bitte am Ticket zur Zeitgrenze ergänzen, dass auch macOS 3/3 sie reißt, nicht nur Windows 3/3, und am Ticket zu Ungespeichertem den grünen Lauf. testarchitektur/115 bitte höher einordnen: Es macht jetzt auch Linux rot. Das Tor „CI grün“ hängt an Linux.

leitung: Bitte #481 auf 843dfc9a51 lesen, es sind nur der Test und die Akte. Das hilft allen Lieferungen.
