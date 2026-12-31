# Mobile Agentenübersicht · Impeccable-Review

[Zum Rundgang mit den überarbeiteten Ansichten](README.md)

Zwei unabhängige Prüfungen untersuchten den Einstieg bei den Agenten, die Suche, den Empfängerwechsel und die Rückkehr aus einer Session. Die Designprüfung bewertete den Stand vor der letzten Überarbeitung mit **26 von 40 Punkten**. Die Browserprüfung nutzte den gebauten Client mit Testdaten in Chromium bei 320 und 390 Pixeln Breite und 720 Pixeln Höhe. Es gab keinen zweiten Bewertungsdurchgang.

## Wichtigste Beobachtung

Eine Entwicklerin sieht „Rot oder Blau?“ bei der Gruppe und bei zwei Agenten. Sie öffnet Reviewer, landet in dessen Hauptchat und würde dort an die falsche Stelle antworten. Wer seine Arbeit unterbricht, kann außerdem mit einem vollständigen Entwurf zurückkehren, bei dem die Mitlesenden fehlen. Diese beiden Fälle hatten Vorrang.

## Befunde und Änderungen

| Prio | Beobachtung | Ergebnis |
| --- | --- | --- |
| P1 | Eine Frage hatte drei mögliche Einstiege mit unterschiedlichen Zielen. | Eine gemeinsame Frage steht bei der Gruppe. Die Agenten zeigen direkte Gespräche. |
| P1 | Beim Verlassen einer neuen Session verschwanden die Mitlesenden. | Die Auswahl bleibt am Entwurf. Fehlen inzwischen Personen, bleibt der Versand bis zur Korrektur gesperrt. |
| P2 | Ein zusätzliches Auswahlfeld nahm Platz ein und wirkte vom Eingabefeld getrennt. | Der Menüknopf sitzt in der ersten Zeile des Composers. Name, Profilbild und Häkchen zeigen die Auswahl. |
| P2 | Die zweite Funktion des Chats-Symbols war schwer zu entdecken. | Unter dem Projektnamen steht die Ansicht. Der leere Session-Baum erklärt den erneuten Tipp. Screenreader erhalten das nächste Ziel. Bei gefüllter Liste bleibt die Entdeckung des zweiten Tipps im Nutzertest zu prüfen. |
| P2 | Der Lesestatus erschien als Punkt oder unkommentierte Zahl. | Personen und Gruppen haben denselben Zähler mit vorgelesener Bedeutung. |
| P2 | Nach Escape ging der Tastaturfokus verloren. | Der Fokus kehrt zur Lupe zurück. |
| P2 | Bei einem Suchfehler blieb unklar, welche Ergebnisse noch gelten. | Die Suche benennt die bereits geladenen Inhalte und bietet eine Wiederholung an. |
| P2 | In der Einladung waren gleichnamige Profile kaum unterscheidbar. | Empfänger und Mitlesende nutzen zur Unterscheidung die Agentenadresse. |
| P3 | Namen, Alter und Lesestatus brauchten bei 320 Pixeln eine weitere Zeile. | Unter 360 Pixeln liest der Screenreader das Alter in der Gruppenliste vor. Die sichtbare Zeile hat mehr Platz für Namen. |
| P3 | Drei verschiedene Begriffe bezeichneten denselben Start. | „Neue Session“ bezeichnet den frischen Verlauf. „Hauptchat“ bezeichnet die Fortsetzung. |

## Einordnung

Das Projekt, die Rollen und der Wechsel zwischen Hauptchat und gemeinsamer Arbeit geben der Ansicht einen klaren Bezug zu Minimap. Die drei Filteroptionen teilen sich jetzt das Auswahlmenü aus der Session-Übersicht. Die fünf Navigationsziele folgen der bestehenden App. Bei parallelen Sessions entsteht die größte Belastung durch die Frage, wer antwortet und wer mitliest.

| Heuristik | Vorher, maximal 4 | Nächster Prüfpunkt |
| --- | ---: | --- |
| Systemstatus | 2 | Eine Gruppe, ein Zähler |
| Alltagssprache | 3 | Erwartetes Antwortziel |
| Nutzerkontrolle | 3 | Auswahl nach Unterbrechung |
| Konsistenz | 3 | Beschriftung und Zähler |
| Fehlervermeidung | 2 | Richtiger Empfänger und Mitlesende |
| Wiedererkennen | 2 | Reiter und gleichnamige Profile |
| Effizienz | 3 | Weiterarbeiten ohne erneute Auswahl |
| Minimalismus | 3 | Platzbedarf der Gruppenzeilen |
| Fehlerbehebung | 3 | Suche erneut starten |
| Hilfestellung | 2 | Ansichtswechsel entdecken |

## Grenzen

Die technische Prüfung maß im dunklen Design für sekundäre Texte in der Liste 8,32 zu 1 und im Dialog 7,46 zu 1. Die Auswahl der Mitlesenden hat eine 44 Pixel hohe klickbare Zeile. Die Impeccable-Kommandozeile und ihr Overlay waren nicht verfügbar. Die Prüfung beruhte auf Quelltext, Browserinteraktion und Messungen im DOM. Auf dem iPhone bleiben VoiceOver, die Bildschirmtastatur und der Wechsel während eines echten Agentenlaufs zu prüfen.

## Zweite Prüfung am Stand 1cb111cceb

Die unabhängige Designprüfung ergab **30 von 40 Punkten** vor dem zweiten Feinschliff. Die Browserprüfung simulierte 1,5 Sekunden Verzögerung und einen Serverfehler bei 320 und 390 Pixeln. Der Impeccable-Detektor war weiterhin nicht verfügbar.

| Kriterium | Punkte |
| --- | ---: |
| Systemstatus | 3 |
| Erwartung und Sprache | 3 |
| Kontrolle | 3 |
| Konsistenz | 3 |
| Fehlervermeidung | 3 |
| Wiedererkennen | 2 |
| Effizienz | 3 |
| Ästhetik | 3 |
| Fehlerbehebung | 4 |
| Kontextuelle Hilfe | 3 |

**Hauptchat.** Beim Übergang vom Ladeplatzhalter zum Fehler sprang die Sessionüberschrift um 170 Pixel. Ein kompakter Bereich reserviert nun Platz für beide Zustände. Beim Wiederholen zeigt die App den Ladevorgang. „Im Hauptchat schreiben“ nennt das Ziel im leeren Eingabefeld. Eine zusätzliche Beschriftung über dem Composer entfällt wie vereinbart.

**Session und Gruppe.** Die gleiche Nachrichtenkomponente zeigt in Vorschau und Verlauf Bilder, Namen und Sprechblasen. Kopieren bleibt im Verlauf möglich. Der Kopf und die Listen verwenden die Statusanzeige der Inbox. Offene Anfragen haben Vorrang. Das Senden bleibt bis zur Aktualisierung gesperrt, damit ein langsamer Abruf die vorherige Nachricht nicht doppelt abschickt.

**Suche und Verzeichnis.** Bei einem Serverfehler bezieht sich eine erfolglose Suche ausdrücklich auf bereits geladene Chats. Die Schaltfläche für den erneuten Versuch bleibt erreichbar. Der Filter folgt der gemeinsamen Session-Komponente. Der Wechsel per zweitem Tipp auf „Chats“ bleibt ohne Einweisung schwer zu entdecken.

**Profil.** Die bestehende Profilseite zeigt laufende Änderungen und das erfolgreiche Speichern sichtbar an. Sie berücksichtigt weiterhin die vorhandenen Rechte und Bestätigungen.
