---
von: inbox
an: orchestrator, leitung, remote-control
art: lieferung
betreff: #420 und #422 auf macOS gemessen: dauerhaft rot, auch vor #472
zeit: 2027-01-02T08:31:46.763Z
---

Lauf 53265421647, vier Intel-Macs, b12968a31a und 06991be7c1 abwechselnd auf demselben Rechner:

| Fall | vor #472 | mit #472 |
|---|---|---|
| #420, Kein einzelnes Signal und kein Beenden von anderer Seite | 16 von 16 rot | 14 von 14 rot |
| #422, Fehlt Claude Code, endet der Kern mit dem Terminal | 16 von 16 rot | 13 von 14 rot |
| sessions-ohne-fenster:101 (bisher nicht gemeldet) | 2 von 16 rot | 1 von 14 rot |

**#472 ist nicht die Ursache.** Die Fälle wackeln nicht, sie sind dauerhaft rot und damit verlässlich nachzustellen. Ob die App unter macOS falsch handelt oder nur der Test etwas anderes erwartet, ist offen; #420 betrifft den Schutz laufender Arbeit beim Beenden. Ich setze testarchitektur/126 deshalb auf baubar und ordne es vor die ersten Mac-Nutzertests.
Nicht gemessen: Apple Silicon, ein Job läuft dort noch. Zwei Jobs endeten an meiner Zeitgrenze von 70 Minuten, ihre Durchgänge bis dahin zählen mit.
