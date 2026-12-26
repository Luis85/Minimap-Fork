# 126: Einmal einrichten, dann ohne PC arbeiten

**What to build:** Der Update-Dienst läuft auf dem Rechner des Nutzers, und ein ganzer Durchgang gelingt nur vom Handy aus.

**Type:** task

**Blocked by:** 121, 122, 123, 124, 200

**Status:** ready-for-human

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A1, A2, A3, A4

Die Projektleitung richtet den Dienst nach Zusage des Nutzers aus ihrem Chat ein. Die Umsetzung baut hier nichts.

## Abnahmekriterien

- [ ] Der Dienst ersetzt `minimap-dev-neustart`, und Remote Control beginnt mit der App (78).
  - Prüfung: critical · von Hand
- [ ] Ein Durchgang vom Handy: Idee nennen, Ticket freigeben, Umsetzung läuft von selbst an, CI wird grün, App aktualisiert sich, neue Funktion ist im selben Chat zu benutzen. Am Rechner klickt niemand.
  - Prüfung: critical · von Hand
- [ ] Ein absichtlich fehlerhafter Probestand führt zum Rückfall, und das Handy erreicht den Rechner danach wieder.
  - Prüfung: critical · von Hand, nicht auf #372
- [ ] Nach einer Stunde ohne Eingabe am Rechner ist er vom Handy erreichbar.
  - Prüfung: critical · von Hand

## Comments
