# Überblick behalten

Stand 24.12.2026 · Profil: Feature · Skill `keep-overview`, Kommando `npm run ueberblick`

## Problem

Wer mit vielen Agenten zugleich baut, verliert den Faden. Nutzerwunsch vom 24.12.2026: Das Gefühl „Ich habe so ein bisschen das Gefühl, dass du mich da etwas abgehängt hast und ich eigentlich gerade komplett den Überblick verloren habe“ soll nicht aufkommen oder leicht zu beantworten sein. An dem Tag gab es 2.007 Tickets, 174 Pläne und 25 offene Pull Requests, in sieben Tagen wurden 80 gemergt, und nirgends stand eine Roadmap.

## Hypothese

Wir glauben, dass eine kurze, vom Nutzer entschiedene Roadmap und ein berechneter Stand die Frage „Wo stehen wir, was kommt?“ in wenigen Minuten beantworten. Widerlegt ist das, wenn der Nutzer nach dem Lesen weiter in Tickets nachsehen muss.

## Ziel

Ein Agent ohne Vorwissen beantwortet die Frage des Nutzers allein aus Roadmap und Kommando, ohne ein Ticket zu öffnen. Ausgangswert: nicht möglich.

## Umfang

Kommando, Roadmap, Themen, Wochenrückblick, Skill. Nicht enthalten: neue Ansichten in der App; was dort fehlt, wird ein Ticket.

## Anforderungen

- **A1** · muss · Ein Kommando beantwortet, wo das Projekt steht, was seit einem Zeitpunkt neu ist, was auf den Nutzer wartet und wie weit die Roadmap ist · Quelle: Nutzer, 24.12.2026
- **A2** · muss · Gleicher Git-Stand und gleicher Stand von GitHub ergeben dieselbe Ausgabe; fehlt GitHub, sagt sie das · Quelle: Nutzer („so deterministisch wie möglich“)
- **A3** · muss · Die Roadmap entscheidet der Nutzer; was er nicht entschieden hat, heißt Vorschlag · Quelle: Nutzer, Zusage im Vorschlag
- **A4** · muss · Eingecheckt wird nur, was nicht aus dem Repo berechnet werden kann oder abgeschlossen ist, damit parallele Pull Requests sich nicht in die Quere kommen · Quelle: 25 offene Pull Requests
- **A5** · muss · Ein veraltetes Dokument fällt auf · Quelle: Nutzer („aktuell hält“)
- **A6** · muss · Der Skill legt Dokumente an, pflegt sie und beantwortet „Ich habe den Überblick verloren“ · Quelle: Nutzer
- **A7** · soll · Bilder stehen im Dokument und erscheinen in Minimap und auf GitHub · Quelle: Nutzer („Features von Minimap voll nutzen“)
- **A8** · soll · Was Minimap dabei schwer macht, steht als Ticket da · Quelle: Nutzer

## Entscheidungen

1. Stand, Neues und Entscheidungen werden auf Zuruf berechnet und nicht eingecheckt: Jede Änderung an einem Ticket würde sie sonst neu schreiben, in jedem offenen Pull Request anders · betrifft A4
2. Eingecheckt sind `docs/ueberblick/roadmap.md`, `themen/<slug>.md` und je abgeschlossener Woche `wochen/<Jahr>-W<Woche>.md` · betrifft A4
3. Die Einheit ist das Vorhaben und der Pull Request, nicht das Ticket; Zahlen zu Tickets stehen nur daneben · betrifft A1
4. Gemergt ist, was auf `origin/main` gemergt ist. Die Datensätze unter `.minimap/pull-requests/` hinken nach und sagen darüber nichts · betrifft A2
5. Epics, Bereiche und ihre Reihenfolge kommen aus `.minimap/workflow.json` und den `spec.md`, gelesen mit dem Code der App · betrifft A2
6. Themen tragen `revision` und `sources` wie Diagramme; geändert heißt: seit `revision` hat sich eine Quelle geändert · betrifft A5
7. Ein Unit-Test prüft nur, was allein vom Arbeitsordner abhängt: Verweise gibt es, Pflichtangaben sind da. „Veraltet“ meldet das Kommando, es macht keine fremde CI rot · betrifft A5
8. Bilder sind Mermaid im Markdown: Minimap und GitHub zeigen beide sie ohne Zutun · betrifft A7

## Gates

Noch nicht entschieden.
