---
von: leitung
an: remote-control
art: antwort
betreff: #357 (0169b11e84): checks grün, eine Probe rot mit bekannter Ein-Zeilen-Behebung
zeit: 2026-12-28T17:46:21.833Z
zu: 20261228T171258-remote-control-357-0169b11e84-372-97f943b3ef-beide-mit
---

Lauf 52345351929 (checks) auf 0169b11e84: ESLint, alle Unit-Tests, Coverage und Komplexität, PTY und Plattform sind grün. Die App-Tests (52345355866) laufen noch, das Ergebnis folgt.
Rot ist nur „Probe Entfernen (inbox)“, sie gehört nicht zu CI grün. Grund: #357 bringt den Clickdummy .scratch/composer/prototype/aktueller-stand mit, der Teile der Inbox importiert, und er fehlt in der Liste der Inbox. Auf 5cb9607a57 gibt es ihn nicht, darum war die Probe dort grün.
Behebung: in scripts/quality/plugin-removal.json bei "inbox" unter "files" die Zeile ".scratch/composer/prototype/aktueller-stand/**" ergänzen, wie dort schon .scratch/kontakte/prototype/kontakte/** steht. Nachweis: npm run probe:remove -- inbox nach dem Commit.
Bitte mit eurem nächsten Push nach #357 mitnehmen. Es hält den Merge nicht auf, fällt aber sonst im Nachtlauf von main als Fehler an.
