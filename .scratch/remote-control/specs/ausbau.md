# Remote Control ausbauen

Stand 24.12.2026 · Entwurf, noch nicht angenommen

## Problem

Das Handy zeigt heute laufende Sessions der offenen Projekte und lässt native Chats und verbundene Terminals bedienen. Pull Requests fehlen, eine neue Session lässt sich nicht starten. Eine externe Session zeigt nur ihre letzten Nachrichten als reinen Text und ein gesperrtes Eingabefeld. Quelle: Auftrag des Nutzers vom 24.12.2026.

## Anforderungen

- **A1** · muss · Das Handy zeigt alle laufenden Sessions. · Quelle: Auftrag
- **A2** · muss · Das Handy zeigt alle Pull Requests und ihre Details. · Quelle: Auftrag
- **A3** · muss · Vom Handy lässt sich eine neue native Session starten und bedienen. · Quelle: Auftrag
- **A4** · muss · Eine Session, in die man nicht schreiben kann (etwa ein externes Terminal), hat eine bessere Ansicht. · Quelle: Auftrag

## Vorschläge im Clickdummy, noch zu entscheiden

1. **Umfang der Liste:** Auch Sessions aus Projekten, die in keinem Fenster offen sind, stehen darin, nur lesbar. Heute fehlen sie.
2. **Nur lesen:** Voller Verlauf statt letzter Nachrichten, die offene Frage mit ihren Antworten, kein gesperrtes Feld. Am unteren Rand stehen Grund und Ausweg „In neuem Chat fortsetzen“. Die externe Session läuft unberührt weiter; läuft sie gerade, arbeitet der neue Chat in einem eigenen Worktree.
3. **Rechte:** „Sessions starten“ ist ein eigenes Recht je Gerät, anfangs aus, vergeben am Rechner wie heute die Freigaben.
4. **Berechtigungen beim Start:** nur „Nur lesen“ und „Mit Freigabe“. „Arbeitsordner freigeben“ und „Ohne Rückfragen“ bleiben am Rechner.
5. **Pull Requests:** lesen und eine Session dazu starten. Kein Merge, keine Freigabe, kein Kommentar vom Handy.
6. **Gestaltung:** Die Handyseite nutzt Tokens, Texte und Komponenten der App statt eigener Farben. Technisch heißt das: ein gebautes Vue-Bündel statt der Zeichenkette in `src/main/adapters/remote-control/page.ts`. Der Zuschnitt des Bündels ist offen.

## Nicht enthalten

Zugriff über das Internet, Push-Nachrichten bei geschlossener Seite. Die Leseansicht am Rechner bleibt unverändert.
