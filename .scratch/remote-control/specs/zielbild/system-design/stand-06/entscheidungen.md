# Stand 06 · Bedienung über den Composer

Der Composer ist die zentrale Bedienoberfläche auf Handy und Desktop. Jede Aktion der App soll dort erreichbar sein. Direkte Knöpfe in einer Ansicht sind Abkürzungen für dieselbe Aktion. Ein Agent ist eine optionale Fähigkeit. Die Grundfunktionen brauchen weder ein Modell noch eine Verbindung.

## Was die Ansicht vorgibt

Beim ersten Start nimmt der Composer die Produktidee auf. Sie legt sofort das erste Vorhaben an. Die Einrichtung läuft als festgelegter Dialog. Mit vorhandenem Anbieter beginnt direkt die gemeinsame Ideenfindung. Ohne Anbieter lässt sich der Entwurf selbst bearbeiten. [Stand 03](../stand-03/README.md) beschreibt den Einstieg. Die Demo setzt beim eingerichteten Projekt ein.

Die folgenden Voreinstellungen sind Vorschläge. Eine angefangene Eingabe hat Vorrang.

| Ansicht | Aktion | Ziel |
| --- | --- | --- |
| Haus | To-do | Nur ich |
| Chat | Nachricht | Aktuelles Gespräch |
| Work und Vorhabenübersicht | Aufgabe | Gewähltes Vorhaben |
| Features | Feature | Projekt |
| Feature | Vorhaben | Dieses Feature |
| Feature-Chat | Nachricht | Dauerhaftes Gespräch |
| Vorschau | Feedback | Vorhaben-Chat |
| Inbox und Einstellungen | Notiz | Nur ich |

Ohne gewähltes Vorhaben fällt die Aufgabe ans Projekt. Anfragen in der Inbox führen zur Nachricht. In der Vollbildvorschau öffnet „Feedback“ den Composer. Eine ausstehende Freigabe nimmt seinen Platz ein.

## Was beim Tippen geschieht

- **Aktion** bestimmt die Wirkung. Erst der beschriftete Knopf führt sie aus. Die Auswahl allein schickt nichts ab.
- **Ziel** bestimmt, wer den Eintrag sieht und wo er wiederzufinden ist. Ein Aktionswechsel schlägt ein passendes Ziel vor. Ein Zielwechsel lässt Text und Bezug stehen.
- **Bezug** hält die Ausgangsstelle beim Schreiben fest. Ein späterer Tipp auf Brot verschiebt einen Hinweis zur Hafermilch nicht. Die aktuelle Stelle lässt sich bewusst übernehmen. „Ohne Bezug“ entfernt den mitgegebenen Ausschnitt. Die Demo behält die Ursprungsansicht für den Rückweg.
- **Entwurf** bleibt pro Ansicht erhalten. Im Produkt gehören Projekt, Objekt und Gespräch zum Schlüssel. Bei neuer Fassung, gelöschtem Ziel oder fehlenden Rechten bleibt der Text erhalten. Vor dem Ausführen muss die Person ein gültiges Ziel oder die aktuelle Fassung wählen.

## Was wir anlegen können

Vorschlag für die Abgrenzung anhand einer Einkaufsliste. Die Begriffe sollen wir mit Nutzern prüfen.

| Auswahl | Zweck | Beispiel |
| --- | --- | --- |
| To-do | Persönliche Erinnerung | Heute mit einer Hand testen |
| Aufgabe | Konkreter Arbeitsschritt | Rückgängig-Knopf zeichnen |
| Ticket | Nachvollziehbare Anforderung oder Problem | Ein Versehen muss korrigierbar sein |
| Feature | Dauerhafte Produktfunktion mit eigenem Chat | Gemeinsame Einkaufsliste |
| Vorhaben | Ein abgegrenzter Änderungsstand | Artikel abhaken |

Ein Feature kann viele Vorhaben haben. Work zeigt die laufende Arbeit. Ein Vorhaben hat einen eigenen Fortschritt und bei Git-Anbindung einen eigenen Arbeitsbereich und einen Draft-PR. Ohne Git bleibt das Vorhaben lokal. Chats, Entscheidungen, Entwürfe und Ergebnisse bilden die verknüpfte Projektdokumentation. Ein neuer Änderungswunsch nach Abschluss startet ein verknüpftes Vorhaben. Der Feature-Chat bleibt bestehen.

## Gleiche Bedienung auf beiden Geräten

Die gemeinsame Aktionsliste liefert für jede Ansicht dieselben erlaubten Ziele, Eingaben, Prüfungen und Ergebnisse. Am Handy öffnet sich die Auswahl von unten, auf dem Desktop mittig. Alle Aktionen sind antippbar. Die Tastatur ergänzt sie mit `/` im leeren Feld, Eingabe für eine neue Zeile und Strg oder ⌘ plus Eingabe zum Ausführen. Das Plus öffnet „Einfügen“ und „Foto oder Datei“.

Die Liste umfasst auch Navigation, Suche nach Einträgen, Vorschau und Freigabe. Für die App sollen Bearbeiten, Verknüpfen, Zuweisen, Agenten starten und stoppen, Phasenwechsel und Einstellungen dieselbe Logik nutzen. Die Ansicht zeigt die häufigsten Aktionen zuerst. Jede Aktion prüft Berechtigung und Fassung bei der Ausführung erneut. Nach einem Verbindungsabbruch muss der Ausführungsstand geklärt sein, bevor ein zweiter Versuch einen Eintrag erzeugt.

## Wann ein Mensch entscheidet

Mit beauftragtem Agenten kann ein eindeutiger Wunsch direkt Arbeit auslösen. Eine Beobachtung bleibt Feedback, bei Unklarheit fragt der Agent nach. Ohne Agenten bleibt sie ein Eintrag. Keine automatische Weitergabe privater To-dos. Für Phasenwechsel und Übernahme gilt die ausdrückliche Entscheidung in der Karte aus [Stand 05](../stand-05/entscheidungen.md). Eine Nachricht oder ein Tastenkürzel im Textfeld kann sie nicht ersetzen. Veröffentlichung bleibt separat.

## Umfang der Demo

Die [Demo](Composer.html) zeigt zehn Ansichten eines Beispielprojekts. Acht Eingabearten erzeugen lokale Einträge für eine Browsersitzung. Aufgaben, Tickets und To-dos lassen sich erledigen und wieder öffnen. Neue Features und Vorhaben sind Einträge ohne eigene neue Arbeitsumgebung. Dateien erscheinen nur mit Namen. Agent, Prüfungen und Freigabe sind Beispiele. Es gibt keine Übertragung, Synchronisierung, Rechteverwaltung oder Anbindung an Git, Studio oder ECS. Die Live-App bleibt unverändert.
