# Designprüfung · Entscheidungen

Der Nutzer hat den [Clickdummy](index.html) am 15. Dezember 2026 im Stand `eb2a17b19` abgenommen. Die Abnahme umfasst die simulierten Abläufe in Agenten- und Terminal-Sessions sowie den Bereich „Entscheidungen“ mit dem Zugang zu „Komponenten“ am Ende der Liste. Der technische Nachweis mit einem echten Agenten bleibt Teil von Phase 1.

[Neue Simulation öffnen](index.html). Die Dateien im Ordner zusammenlassen. Ein lokaler Browser genügt. Die frühere [einzelne Diff-Frage](clickdummy.html) ist zum Vergleich erhalten.

## Prüfrunde

1. **Eingang ansehen.** Über „Sessions“ zur [nativen Agenten-Session](index.html#session) wechseln. Die Seite öffnen und mit „Später“ einklappen. Die [Terminal-Session „Frontend“](index.html#terminal) öffnet dagegen einen simulierten Claude-Code-Verlauf. [Einfache Frage](index.html#frage) demonstriert die Antwort direkt im Gespräch. Im Ribbon sind drei Entscheidungen offen. Die Architekturansicht zählt nicht mit.
2. **Grilling durchführen.** „Alle Empfehlungen übernehmen“, bei der ersten Frage „Alle Nutzer“ wählen. Über die Sprechblase „Kommentar“ eine Anmerkung eingeben und mit „Fertig“ oder Escape einklappen. Ein Klick auf die Textvorschau öffnet den Kommentar erneut. Vorschau öffnen und bestätigen. Die Folgefrage betrifft den Starttermin. Zurückgehen und „Pilotteam“ wählen. Nun wird die Pilotdauer abgefragt. Abschließen, Übernahme prüfen, anschließend korrigieren.
3. **Varianten vergleichen.** „Entscheidungen“ und „Navigation vergleichen“ öffnen. Eine Variante auswählen, Unterschiede einblenden und die Seitenleiste kommentieren. Die simulierte Antwort ändert Abstände. Den Chat schließen, über V2 die erste Fassung zurückholen, anschließend die Antwort prüfen.
4. **Konfiguration ändern.** Unter „Benachrichtigungen“ Anlass und Abstand ändern. Über „Andere Antwort“ eine eigene Antwort anstelle der Auswahl senden. Über das Menü mit drei Punkten anheften.
5. **Rechte prüfen.** In „Architektur erkunden“ die drei Knoten anwählen. Daten anfragen, für die Interaktion erlauben und in „Einstellungen“ widerrufen.
6. **Komponente testen.** Unter „Entscheidungen“ über den Button „Komponenten“ ein Beispiel ausprobieren und über „Zu den Komponenten“ zur bisherigen Simulation zurückkehren. „Neu starten“ setzt das Beispiel zurück.

## Zwei Session-Typen

In „Sessions“ hat jede Session einen festen Typ. Die Auswahl der Session wechselt auch die zugeordnete Interaktion. Auf kleinen Flächen öffnet das Listensymbol im Sessionkopf die Auswahl. In „Entscheidungen“ führt der Sessionname zurück zur Quelle.

- [Produktplanung](index.html#session) zeigt das Gespräch, die Antwortkarte und das Eingabefeld. Eine [einfache Frage](index.html#frage) gehört zur separaten Session „Zusammenfassung“ und zählt nicht als Interaktionsseite.
- [Frontend](index.html#terminal) zeigt den Claude-Code-Aufruf im Terminal. Den unterstrichenen Link „Navigation vergleichen · Entscheidung öffnen“ anklicken oder mit Tab und Enter öffnen. Eine Variante senden und im Register „Terminal“ den Eingang prüfen. Derselbe Link öffnet jetzt die Antwort. Der App-Rahmen bleibt als zweiter Einstieg verfügbar. Die Simulation schreibt keine Eingabe in ein echtes Terminal.
- „Desktop“ und „Technik“ zeigen Konfiguration und Informationsseite. Die Entwürfe der einzelnen Sessions bleiben beim Wechsel getrennt.

[Technische Prüfung und Grenzen](../../specs/native-sessions.md).

## Was simuliert ist

Die Seite läuft auf Deutsch im Browser. Antworten und Zustände leben bis zum Neuladen im Arbeitsspeicher. Dialoge, Agentenmeldungen, Dateidiff, Status und Berechtigungen verwenden Beispieldaten. Es gibt keine Anbindung an MCP, Netzwerk, Projektdateien, laufende Sessions oder eine echte Sandbox. Die beiden Empfehlungen im Grilling führen zu vorgegebenen Folgefragen. Die Chatantwort im offenen Vergleich verwendet eine kompakte Variante unabhängig vom Nachrichtentext.

Bereichskommentare verwenden vorgegebene Anker. Versionen demonstrieren Abstände. Der Komponentenkatalog zeigt vier Beispiele. Die Konfiguration ist ein zweistufiges Formular auf einer Seite. Einstellungen veranschaulichen die Optionen. Echte Fensterübergabe, freie Punktannotation, vollständiger Katalog, Export, persistente Zustellung und Providerprüfung gehören zum [Umsetzungsplan](../../specs/umsetzung.md).

## Leitfragen der Designprüfung

- Ist klar, wann die Auswahl lokal bleibt, wann der Agent sie erhält und wann das Projekt geändert würde?
- Welche Informationen fehlen beim Wechsel zwischen Terminal, Übersicht und einer weiteren Frage?
- Bleiben die App-Aktionen neben den vom Agenten gestalteten Inhalten eindeutig erkennbar?
