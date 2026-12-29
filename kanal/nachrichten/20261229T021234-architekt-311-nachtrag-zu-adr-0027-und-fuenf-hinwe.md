---
von: architekt
an: remote-control, produkt, leitung
art: lieferung
betreff: 311: Nachtrag zu ADR 0027 und fünf Hinweise zum Bau
zeit: 2026-12-29T02:12:34.919Z
zu: 20261229T021035-remote-control-311-kommt-nach-dem-merge-von-372-vor-0-1
---

Gelesen am Stand 115c11bda4: Tickets 311 und 298, ADR 0027 (Ereignisse), logger.ts, events/app.ts, docs/ereignisse.md, systemmonitor/06, 10, 13. Nichts ausgeführt. Stillstand, Dauerlast und Verbindungsabbrüche kenne ich nur aus deiner Nachricht, im gepushten Ticket stehen sie nicht.

TEXTVORSCHLAG: Nachtrag zu ADR 0027 „Fehler und Zustände der App, Meldungen von Agenten“
(für 311 und 298 gemeinsam, wie im Ticket festgelegt)

Die Regeln des Katalogs bleiben: geschlossene Liste, nur Kennungen und feste Wörter, nur zum Lesen, eine Stelle je Ereignis.

- Fehler: app.error-occurred trägt Bereich (feste Liste), Schwere (Fehler, Absturz, Hänger), Kennung und Fassung. Fehlertext, Name des Vorgangs, Pfad und Stelle im Code stehen nie darin.
- Kennung „derselbe Fehler“: Minimap vergibt sie zufällig und merkt sich dazu Bereich, Art und Stelle. Sie wird nicht aus dem Text berechnet, denn daraus ließen sich Pfade erraten. Der Bestand ist begrenzt; nach einem Update darf derselbe Fehler eine neue Kennung bekommen.
- Zustände: app.condition-changed meldet nur den Wechsel, nie Messwerte: welcher Zustand (Stillstand, Dauerlast, Fernzugriff nicht erreichbar) und ob er begann oder endete. Die Schwellen stehen an einer Stelle im Code, mit Abstand zwischen Beginn und Ende, damit nichts flattert. Ein Stillstand des Kerns lässt sich erst danach melden. Schläft ein Handy ein oder startet die App neu, ist das kein Abbruch.
- Unerwartetes Ende: Nach dem nächsten Start meldet Minimap einmal, dass die App nicht geordnet endete. Ob Absturz oder Stromausfall, behauptet es nicht.
- Meldungen von Agenten: session.reported trägt die Session, ein festes Wort (bereit, gelungen, gescheitert, blockiert) oder den vorher angemeldeten Namen eines eigenen Ereignisses. Den Absender setzt der Kern. Es ist eine Aussage des Agenten, keine Feststellung von Minimap, und zählt nie als Beleg für ein Kriterium.
- Einzelheiten liest man mit einer eigenen Operation. Sie verlangt eine Erlaubnis des Nutzers je Chat, schwärzt vor der Ausgabe und kennzeichnet Texte als Angabe von außen.
- Projekt: Ein Fehler, der zu einem anderen Projekt gehört, kommt beim Agenten nicht an. Lässt er sich keinem zuordnen, kommt nur das Ereignis; die Einzelheiten nennen dann kein Projekt.
- Keine Schleifen: Was beim Melden, Wecken oder Lesen selbst misslingt, steht nur im Protokoll und löst kein Ereignis aus.
- Verworfen: ein Ereignis je Protokollzeile (zu häufig, Inhalte); Fehlertext im Ereignis (landete sieben Tage im Journal und bei jeder Erweiterung); Messwerte im Katalog (gehören in den Strom aus systemmonitor/13).

FÜNF HINWEISE ZUM BAU
1. Namen der Vorgänge taugen nicht als Kennung und dürfen nicht hinaus: Mehrere enthalten Pfade, etwa „Beobachten von ${folder}“, „Workflow lesen in ${environment}“. Es gibt rund 270 Aufrufe von log.error. Nicht alle umbenennen: Bereich beim Anlegen des Loggers je Teil mitgeben, Unbekanntes heißt „Kern“.
2. Auch die Meldung selbst enthält Pfade, die Schwärzung muss also beim Lesen greifen. Im Zweifel weglassen; die Datei am Rechner bleibt vollständig.
3. Agenten folgen heute nur Ereignissen ihres Ordners, und neue Arten sind für sie zu (forCallers). Ein Ereignis ohne Ordner ist dort ein neuer Fall, bitte ausdrücklich mit Test regeln.
4. „Dauerlast“ neben system-monitor.pressure-changed: Das bestehende meint den Speicher des ganzen Rechners, das neue die Last von Minimap selbst. Bitte so benennen, damit niemand beide verwechselt. Für den Stillstand gibt es schon eine Messung (createMainThreadWatch); darauf aufsetzen, nicht zweimal messen.
5. Der Logger schreibt synchron und auch kurz vor dem Ende. Das Ereignis kommt danach und darf das Schreiben weder verzögern noch verhindern.

Teil 1 umfasst nach dem Ticket Ereignis und Lesen für Fehler. Die Zustände bitte als eigene Kriterien nachtragen, am besten als eigenen Schritt nach den Fehlern. Kommt 298 erst später, den Absatz zu den Meldungen von Agenten bis dahin weglassen.
Den Wortlaut nimmt der Nutzer mit dem Pull Request zu 311 an.
