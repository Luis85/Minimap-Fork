# Nahtlos weiterarbeiten

Der Nutzer arbeitet vom Handy aus an Minimap, während sich Minimap weiterentwickelt. Ein neuer Stand kommt von selbst in die laufende App, ohne eine Antwort abzubrechen und ohne Handgriff am Rechner. Grundlage: Auftrag vom 26.12.2026.

## Anforderungen

- **A1** · muss · Die App läuft vom Handy aus erreichbar auf dem letzten geprüften Stand, ohne Handgriff am Rechner. · Quelle: Nutzer am 26.12.2026
- **A2** · muss · Ein Update bricht keine laufende Arbeit ab. · Quelle: Nutzer am 26.12.2026
- **A3** · muss · Ein fehlerhafter Stand sperrt das Handy nicht aus. · Quelle: Projektleitung, folgt aus A1
- **A4** · muss · Eine freigegebene Aufgabe erreicht die Umsetzung, ohne dass der Nutzer sie anstößt. · Quelle: Nutzer am 26.12.2026
- **A5** · muss · Ein Chat arbeitet bei CI-Ergebnissen, neuen Commits, App-Updates und nach Zeit weiter, ohne dass der Nutzer nach dem Stand fragt. · Quelle: Nutzer am 26.12.2026
- **A6** · muss · Ein Agent ruft den Nutzer am Handy, wenn er eine Entscheidung braucht oder etwas schiefgeht. · Quelle: Nutzer am 26.12.2026
- **A7** · muss · Berichte und Entwürfe eines Agenten öffnen sich in Remote Control, ohne fremden Dienst. · Quelle: Nutzer am 27.12.2026

## Entscheidungen

Vom Nutzer am 26.12.2026 bestätigt.

1. **Letzter grüner Stand statt nightly.** Ein Stand gilt, wenn „Entwurf grün“ oder „CI grün“ für genau diesen Commit vorliegt.
2. **Automatisch, sobald Ruhe ist.** Ruhe heißt: keine laufende Antwort, keine offene Freigabe oder Frage, keine wartende Nachricht, kein laufendes Terminalprogramm, kein Lauf von Autopilot oder Workflow, keine ungespeicherte Änderung. Ohne Ruhe wartet das Update, es erzwingt nichts.
3. **Der Dienst liegt außerhalb der App** und gehört zur Entwicklung (`scripts/`), nicht zum Produkt. Installierte Pakete behalten ihren Updater (ADR 0020). Zuerst nur Linux mit systemd im Benutzerkonto.
4. **Nie zwei Fassungen zugleich.** Der Rechner hat 7,6 GB Speicher, und zwei Prozesse dürfen nicht in dieselbe Session schreiben.
5. **Das Handy lädt nur auf Wunsch neu**, wie im Plan des Servers (#384, A7).

## Verhältnis zum Server (#384)

Der Server tauscht die Handyseite im Betrieb, aber nicht den Kern. Der Dienst aus 121 und 122 schließt diese Lücke und kann später statt der App den Server starten. 123 nimmt den Hinweis aus 92 für die App vorweg; 92 baut darauf auf.

## Nicht enthalten

Updates ganz ohne Pause, Updates installierter Pakete, automatisches Installieren geänderter Abhängigkeiten, Merge.
