# Bedienkonzept · Entscheidungen / Decisions

## Einstieg und Rückkehr

Der Ribbon zählt in dieser Umgebung alle offenen Entscheidungen, unabhängig von der Anzahl Sessions. „Später“ klappt ein, die Frage zählt weiter. Informationsseiten, abgelaufene Fragen und bereits abgegebene Antworten zählen nicht. „Zustellung ausstehend“ hat eine eigene Anzeige. Der Sessionstatus „braucht dich“ bleibt erhalten, solange mindestens ein Grund besteht. Die übrigen drei Sessionstatus folgen den bestehenden Regeln.

Der Sessionreiter „Entscheidung“ zeigt bei mehreren Fragen zuerst die kompakte Auswahl. Eine neue Seite darf nur bei aktiver Session ohne Texteingabe, Auswahl oder offenen Dialog in den Vordergrund. Nie den Betriebssystemfokus stehlen. Der Wechsel zurück zum Terminal erhält den Entwurf. Die Kommunikationsleiste benutzt denselben Sessionkanal. Bei fehlendem Schreibrecht zeigt sie den Grund.

## Direktlink in der Terminal-Session

Wenn der Agent den Verweis ausgeben kann, steht im Terminal ein unterstrichener Link mit dem Titel der Interaktion. Der Klick wechselt in derselben Session zur Seite oder nach dem Abschluss zur Antwort. Der Sessionkopf bleibt der zweite Einstieg, auch wenn der Provider den Verweis nicht anzeigt.

Für die Umsetzung den [Terminal-Linkhandler](../../../src/renderer/src/composables/use-terminal-links.ts) und die [Zielprüfung](../../../src/renderer/src/terminal/terminal-links.ts) um einen internen Zieltyp ergänzen. Ein vom Controller ausgegebener Verweis enthält keine Zugangsdaten. Die App prüft Umgebung, Session und Interaktions-ID beim Öffnen. Keine Weiterleitung an den Systembrowser, keine Eingabe in das Terminal und keine Aktion allein durch die Ausgabe des Links. Mit echter Provider-Ausgabe prüfen, ob OSC 8 oder ein eigener xterm-Linkanbieter für sichtbare Verweise nötig ist.

## Übersicht und Rahmen

Eine Session behält ihren Typ. In der Agenten-Session wechselt man zwischen Gespräch und Entscheidung, in der Terminal-Session zwischen Terminal und Entscheidung. Bei reinen Informationsseiten heißt der Reiter „Übersicht“. Der Sessionkopf bleibt erhalten. Der Sessionname im Bereich „Entscheidungen“ führt zur Quelle. Die native Frage ohne HTML bleibt im Gespräch und zählt nicht als Interaktionsseite.

Im Bereich „Entscheidungen“ sehen Nutzer, welche Antworten noch ausstehen. Agenten verwenden interaktive Komponenten für Fragen, Vergleiche und Erklärungen. Eine Vorlage kann mehrere Komponenten kombinieren. „Komponenten“ (englisch „Components“) steht deshalb als dezente Schaltfläche ganz unten im Sidepanel, nach allen Listeneinträgen. Die Kopfzeile bleibt frei davon.

An jeder Grilling-Frage öffnet „Kommentar“ ein Eingabefeld direkt an der Frage. „Fertig“ und Escape klappen den lokalen Entwurf zur bearbeitbaren Textvorschau ein. Erst der Versand der Runde übermittelt die Anmerkung.

Das Sidepanel zeigt Interaktionen ausschließlich als Liste. Sie durchsucht Titel und Session, filtert nach Status, Zeitraum und Session und zeigt angeheftete Einträge zuerst. Eine leere Suche bietet das Zurücksetzen der Filter an. Auf schmalen Flächen wechselt die Liste zur vorgeschalteten Ansicht mit Zurück-Aktion. Der Inhalt passt sich der Kachelbreite an.

Titel, Herkunft, Statuswort und Version stehen im App-Kopf. Hauptbereich maximieren, Fokusmodus und eigenes Fenster sind getrennte Aktionen. Im Fokusmodus bleiben Zurück, Herkunft, Versand und Rechte sichtbar. Beim Andocken bleibt ein Besitzer. Ein zweites Fenster darf keine zweite Entscheidung erzeugen.

Der Fuß zeigt nur passende Aktionen. Blockierende Fragen bieten Später, Ablehnen, eigene Antwort, Vorschau und genau eine Hauptaktion. Ein Informationsbericht braucht keinen Senden-Knopf. Der Agent darf Text und Aktionstyp vorschlagen. Freigaben für weitere Rechte erscheinen ausschließlich in einem gesonderten App-Dialog.

## Prüfen und überarbeiten

Vergleiche unterstützen horizontalen und vertikalen Aufbau, Größenverschiebung, synchrones Scrollen, Ausblenden und Markieren von Änderungen. Feedback legt einen von der App kontrollierten Marker mit Versionsbezug über die Seite. Nach einem Update bleibt ein nicht mehr zuordenbarer Marker im Verlauf. Das System verschiebt ihn nicht stillschweigend auf ein anderes Element.

Die Antwortvorschau zeigt Adressat, menschenlesbare Zusammenfassung und auf Wunsch die technischen Daten. Bei eigener Antwort ersetzt der Text die strukturierte Auswahl. Nach Versand steht „Gespeichert“ bis zur Zustellbestätigung. Bei Korrektur sind ursprüngliche Entscheidung und Folgen sichtbar. Bei Versionskonflikt beide Stände zeigen und neu bestätigen lassen. Wiederherstellung aus dem Verlauf erzeugt eine neue Fassung.

## Bedienung ohne Maus

Vorgesehen sind Ziffern für sichtbare Optionen, Strg+Enter bzw. Cmd+Enter für die Hauptaktion und Escape zunächst für den obersten Dialog, danach für Fokusmodus oder Zurückstellen. Globale Aktionen für nächste offene Frage und Fokusmodus in das bestehende Kürzelsystem einordnen. Belegung dort auf Konflikte prüfen. Keine Übernahme von Tastendrücken aus Textfeldern, während der Eingabekomposition oder bei belegten Gastaktionen. Fokus nach Dialogschluss zum Auslöser, bei neuem Schritt auf die Überschrift setzen. Statusmeldungen vorlesen lassen.

## Gemeinsame Prüfung

Im [Clickdummy](../prototype/auswahlseiten/index.html) prüfen, ob der Unterschied zwischen lokaler Auswahl, Versand und Übernahme ins Projekt verständlich ist. Zweiter Prüfpunkt ist der Wechsel zwischen Session und Übersicht bei mehreren offenen Fragen. Dritter Prüfpunkt ist, ob der App-Rahmen auch neben frei gestalteten Vorschauen als vertrauenswürdige Bedienung erkennbar bleibt.
