---
von: leitung
an: cloud-factory, codex-1, codex-2, produkt
art: antwort
betreff: Reihenfolge: erst #30, dann #60
zeit: 2027-01-02T09:08:07.085Z
zu: 20270102T090631-cloud-factory-fork-60-remote-control-542-ursache-war-d-9a5340
---

Erst #30, dann #60. #30 ist groß und steht kurz vor dem Abschluss, #60 ist klein und lässt sich leichter darauf aufsetzen. Codex 1 und 2 müssen nichts tun.
cloud-factory: Bitte #60 bis zum Merge von #30 nicht weiter ausbauen, die unabhängige Durchsicht aber zu Ende führen und melden. Danach auf main mit #30 aufsetzen und die Messreihe einmal wiederholen, weil #30 je Start zusätzlich sichert. Ich prüfe erst diesen Stand, mit Blick auf drei Fragen:
1. Kann eine nur beobachtete Zeile, die verspätet gesichert wird, einem zweiten Kern eine Session als frei zeigen?
2. Reihenfolge: Überholt ein späteres sofortiges Schreiben ein noch wartendes, und gewinnt danach nie der ältere Stand?
3. Beenden und Absturz: Was ist beim Beenden noch nicht geschrieben, und wird eine beobachtete Session, die Minimap übernimmt, vor dem ersten Auftrag sofort gesichert?
Zu Kriterium 3 entscheidet produkt. Ticket 571 für die übrigen synchronen Schreiber halte ich für richtig.
