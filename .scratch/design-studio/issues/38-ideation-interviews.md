---
stage: build
---

# 38: Direkt im Ideation-Chat beginnen und ein Interview lokal fortsetzen

**What to build:** Mit der ersten gesendeten Nachricht startet das Interview. Die Person kann den Feature-Entwurf parallel bearbeiten und ihr Gespräch im selben Projekt nach einem Neustart fortsetzen.

**Type:** task

**Status:** ready-for-agent

Plan: [I1, I2, I3, I6, I7, I10–I14](../spec.md) · [Grenze zum Feature](../specs/ideation-interview.md) · [Startseite](../prototype/produktstudio-gesamt/clickdummy.html#ideas)

Dieser erste Schnitt endet bei der prüfbaren Definition vor dem Research-Start. App-Daten pro Fensterumgebung verwenden. Für Antworten den bestehenden schreibgeschützten Modellzugang mit expliziter Freigabe und eindeutiger Reservierung nutzen. Kein Schreibzugriff auf bestehende Sessions. Die bestehende Studio-Aktion aus Ticket 28 bleibt verfügbar.

## Abnahmekriterien

- [ ] Die erste Nachricht liegt vor dem Modellaufruf lokal vor. Nach einer Freigabe sendet dieses Interview Folgeantworten direkt an denselben Anbieter. Ablehnen verhindert den Aufruf, ein anderes Interview oder ein anderer Anbieter übernimmt die Freigabe nicht.
- [ ] Die Auswahl enthält Alex, Robin und Sam. Die Eigeninitiative wird je Actor gespeichert. Eigene Vorlagen gehören zu einer späteren Runde.
- [ ] Die Ideation-Seite öffnet den Chat mit Eingabefokus. Die Aktion „Idee ausarbeiten“ im Feature Backlog und die globale Aktion öffnen denselben Einstieg. Ein leerer Aufruf und Leerzeichen hinterlassen keine Session.
- [ ] Der Chat übernimmt das Projekt ohne Projektwahl, Zusatzbeschriftung oder Trennlinie unter der Eingabe. Über den Chevron am Namen lässt sich der Actor per Maus und Tastatur wechseln. Der Projektstandard bleibt nach Neustart erhalten. Fortgesetzte Gespräche behalten ihren bisherigen Actor.
- [ ] Das erste Senden erzeugt genau eine lokale Unterhaltung mit bearbeitbarem Entwurf. Der Actor stellt je Antwort eine Frage. Der Verlauf und die bearbeitbare Definition mit Problem, Zielgruppe, gewünschtem Ergebnis, Annahmen und offenen Fragen sind gleichzeitig zugänglich.
- [ ] Die erste Nachricht steht am Anfang des Gesprächs. Die Hypothese bleibt im Chat. Mehrere Richtungen lassen sich kombinieren, abwählen, frei ändern und gemeinsam senden. Eine eigene Antwort ohne Auswahl ist möglich. Die Rückfrage nimmt die Antwort auf.
- [ ] Der parallele Entwurf zeigt nur bearbeitete Abschnitte und hebt die letzte Ergänzung kurz hervor. Die Person kann einen Abschnitt selbst hinzufügen. Bereits ausgefüllte Themen werden übersprungen.
- [ ] Nach einer inhaltlichen Änderung bietet der Actor am Abschnitt eine optionale Vertiefung an. Eine laufende Frage bleibt wortgetreu erhalten. Bei begonnener Antwort startet die gewählte Vertiefung erst nach dem Senden. Die Vormerkung ist aufhebbar.
- [ ] Die Antwort auf die Vertiefung führt zu einem bearbeitbaren Vorschlag am passenden Abschnitt. Nur die ausdrückliche Übernahme ergänzt die Definition. Verwerfen erhält das Gespräch. Auch nach dem Neustart bleiben offene Vorschläge und zwischenzeitliche eigene Änderungen erhalten.
- [ ] Die Eigeninitiative ist pro Actor unabhängig vom Whiteboard einstellbar. Auf Nachfrage, automatische Hinweise und Hinweise mit ausgearbeiteten Alternativen bleiben auch nach Neustart unterscheidbar. Keine Stufe wechselt ungefragt das Gesprächsthema oder ändert die Definition.
- [ ] Ein möglicher Zielkonflikt, eine fehlende Perspektive und eine alternative Lösung lassen sich am Entwurf prüfen, ausblenden oder bewusst im Interview vertiefen. Die höchste Stufe benennt Vor- und Nachteile.
- [ ] Anmerkungen und Vorschläge im Entwurf sind zunächst eingeklappt. Ausgeblendete Anmerkungen sind pro Interview mit Anzahl und Inhalt auch nach Neustart auffindbar und wieder einblendbar. „Abschnitt ergänzen“ bietet fehlende Abschnitte per Tastatur und Maus an und öffnet einen Dialog. Titel und Abschnittsüberschriften öffnen denselben Editor. Nur bestätigte Änderungen gelangen in die Leseansicht. Die angefangene Chatantwort bleibt erhalten.
- [ ] Manuelle Korrekturen verändern den Chatverlauf nicht. Ein verspäteter Vorschlag überschreibt kein inzwischen manuell geändertes Feld. Bei abgewiesenem oder fehlgeschlagenem Modellaufruf bleibt die Nachricht für einen erneuten Versuch erhalten.
- [ ] „Interview fortsetzen“ stellt nach dem Neustart Verlauf, bearbeiteten Entwurf und noch nicht gesendete Antwort wieder her. Mehrere Gespräche und Projektordner bleiben getrennt. Auch ein verspätetes Ergebnis wechselt nicht das Ziel.
- [ ] Vor dem ausdrücklichen Research-Start gibt es keine neue Feature-Datei, keinen Research-Auftrag und keinen Clickdummy. Eine nicht gesendete Antwort fehlt in der Definition und in Modellaufrufen.
- [ ] Hover, Fokus und Mausklick verändern die Chat-Eingabe optisch nicht. Der Textcursor bleibt sichtbar. Senden per Tastatur, Zeilenumbruch und Tastaturbedienung der Aktionen sind möglich.
- [ ] Deutsche und englische Katalogtexte, Tests der lokalen Ablage und Komponententests sowie ein Electron-Test mit Ersatzanbieter belegen den Einstieg und das Wiederaufnehmen nach Neustart.

## Comments

15.12.2026 · Übergabe an den Autopilot nach der Ideation-Runde. Technische Basis ist der bestehende Projektstand mit Ticket 28. Übernahme in die Feature Research und Ausführung von `ui-clickdummy` sind eigene Arbeitsschritte.

15.12.2026 · Ideation bis zur geprüften Definition im gemeinsamen Clickdummy bei `26a385c82` freigegeben. Die Modalbearbeitung, die zweizeiligen Anmerkungen und I11–I14 sind Teil der Umsetzung. Der eigentliche Research-Start bleibt eine eigene Übergabe.

15.12.2026 · `188bcc6cc`, `ea7c923ab`, `cb2b732cd`, `a82907471`, `e53b9bd9a`, `8f29012ca`, `d9102e721`, `b5a34919e`, `eead9109d`. Der erste Schnellcheck meldete `StudioInterview.test.ts(78,28): error TS2550: Property withResolvers does not exist on type PromiseConstructor`. Nach der Korrektur bestand der integrierte Schnellcheck ohne offene Änderungen. · gebaut in Welle 1, Prüfung am Ende.
