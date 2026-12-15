# Designprüfung · Interaktionen

[Neue Simulation öffnen](index.html). Die Dateien im Ordner zusammenlassen. Ein lokaler Browser genügt. Die frühere [einzelne Diff-Frage](clickdummy.html) ist zum Vergleich erhalten.

## Prüfrunde

1. **Eingang ansehen.** Über „Sessions“ zur [nativen Agenten-Session](index.html#session) wechseln. Die Seite öffnen und mit „Später“ einklappen. Das Register „Terminal“ zeigt den separaten Terminal-Einstieg. [Einfache Frage](index.html#frage) demonstriert die Antwort direkt im Gespräch. Im Ribbon sind drei Entscheidungen offen. Die Architekturansicht zählt nicht mit.
2. **Grilling durchführen.** „Alle Empfehlungen übernehmen“, bei der ersten Frage „Alle Nutzer“ wählen und kommentieren. Vorschau öffnen und bestätigen. Die Folgefrage betrifft den Starttermin. Zurückgehen und „Pilotteam“ wählen. Nun wird die Pilotdauer abgefragt. Abschließen, Übernahme prüfen, anschließend korrigieren.
3. **Varianten vergleichen.** „Interaktionen“ und „Navigation vergleichen“ öffnen. Eine Variante auswählen, Unterschiede einblenden und die Seitenleiste kommentieren. Die simulierte Antwort ändert Abstände. Den Chat schließen, über V2 die erste Fassung zurückholen, anschließend die Antwort prüfen.
4. **Konfiguration ändern.** Unter „Benachrichtigungen“ Anlass und Abstand ändern. Über „Andere Antwort“ eine eigene Antwort anstelle der Auswahl senden. Über das Menü mit drei Punkten anheften.
5. **Rechte prüfen.** In „Architektur erkunden“ die drei Knoten anwählen. Daten anfragen, für die Interaktion erlauben und in „Einstellungen“ widerrufen.
6. **Vorlage testen.** In „Vorlagen“ ein Beispiel ausprobieren und über „Zur Bibliothek“ zur bisherigen Simulation zurückkehren. „Neu starten“ setzt das Beispiel zurück.

## Native Agenten-Session

Der Schalter „Einfache Frage ausprobieren“ wechselt zwischen zwei Beispielen. Das erste zeigt eine Auswahl direkt im Gespräch. Sie zählt nicht als eigene HTML-Seite. Das zweite öffnet dieselbe Interaktion, die auch unter „Interaktionen“ erreichbar ist. Auswahl und Verlauf bleiben beim Wechsel erhalten. [Technische Prüfung und Grenzen](../../specs/native-sessions.md).

## Was simuliert ist

Die Seite läuft auf Deutsch im Browser. Antworten und Zustände leben bis zum Neuladen im Arbeitsspeicher. Dialoge, Agentenmeldungen, Dateidiff, Status und Berechtigungen verwenden Beispieldaten. Es gibt keine Anbindung an MCP, Netzwerk, Projektdateien, laufende Sessions oder eine echte Sandbox. Die beiden Empfehlungen im Grilling führen zu vorgegebenen Folgefragen. Die Chatantwort im offenen Vergleich verwendet eine kompakte Variante unabhängig vom Nachrichtentext.

Bereichskommentare verwenden vorgegebene Anker. Versionen demonstrieren Abstände. Galerie und Vorlagen zeigen Symbole und vier Beispiele. Die Konfiguration ist ein zweistufiges Formular auf einer Seite. Einstellungen veranschaulichen die Optionen. Echte Fensterübergabe, freie Punktannotation, vollständiger Katalog, Export, persistente Zustellung und Providerprüfung gehören zum [Umsetzungsplan](../../specs/umsetzung.md).

## Für die gemeinsame Abnahme

- Ist klar, wann die Auswahl lokal bleibt, wann der Agent sie erhält und wann das Projekt geändert würde?
- Welche Informationen fehlen beim Wechsel zwischen Terminal, Übersicht und einer weiteren Frage?
- Bleiben die App-Aktionen neben den vom Agenten gestalteten Inhalten eindeutig erkennbar?
