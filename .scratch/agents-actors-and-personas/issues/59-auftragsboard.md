# 59: Auftragsboard und Klärung im Direktchat

**What to build:** Wie wird aus einem kurzen Titel ein ausführbarer Auftrag und wie erkennt die Person, wann der Agent noch etwas von ihr braucht?

**Type:** prototype

**Status:** needs-info

[G17–G19](../spec.md) · [Auftragsboard](../../design-studio/prototype/produktstudio-gesamt/clickdummy.html#jobs) · [Leitstelle](54-agents-leitstelle.md) · [Auftragsgrenzen](48-auftragsgrenzen.md)

## Abnahmekriterien

- [ ] Das Board verwendet Spalten, Zähler, Karten und die Anlegeaktion des Feature-Boards. Nur Aufträge des aktuellen Projektordners erscheinen.
- [ ] Titel und vorausgewählter Agent genügen. Ein anderer Agent kann vor dem Anlegen gewählt werden. Abbrechen hinterlässt keine Karte.
- [ ] Die Karte in der Inbox und das Gespräch verweisen aufeinander. Die Person kann die Klärung später fortsetzen.
- [ ] Ein geklärter Auftrag startet über „Bereit“ automatisch. Ein offener Zugriff bleibt freigabepflichtig.
- [ ] „Braucht dich“ zählt jede Rückfrage einmal. Nach der Antwort setzt der Agent den Auftrag fort. Der Verlauf bleibt auch unter „Beendet“ erreichbar.
- [ ] Jede Karte öffnet den Chat mit dem zuständigen Agent und eine kompakte Übersicht mit Ziel, erledigten Schritten, aktuellem Schritt und Ergebnissen. Bei schmalem Fenster bleibt der Entwurf beim Wechsel zwischen Chat und Details erhalten.
- [ ] Ein Zwischenstand oder Ergebnis öffnet sich in der Vorschau. „Im Chat zitieren“ erhält den Nachrichtentext und sendet nichts. Ein bestehendes Zitat wird nur durch „Zitat ersetzen“ ersetzt.
- [ ] Eine Nachricht löst keine Freigabe und keine fachliche Entscheidung aus.

## Offene Entscheidungen

- Was macht einen Auftrag ausreichend konkret und wie kann die Person einen bevorstehenden Start unterbrechen?
- Wie wird der Standard-Agent für Aufträge bestimmt? Welche Regeln gelten für parallele Aufträge desselben Agents?
- Welche Änderungen dürfen durch Ziehen einer Karte ausgelöst werden? Wie werden abgebrochene und gescheiterte Aufträge wieder aufgenommen?

## Comments

16.12.2026 · Für den Clickdummy stammen die Styles aus BoardColumns.vue, BoardCard.vue und BoardStageDot.vue. In der App die gemeinsamen Darstellungsteile von den Ticketaktionen trennen. Die Übergänge folgen dem Auftragszustand. Die Simulation speichert den Zustand im Tab und prüft beispielhafte Antworten über einfache Textregeln. Sie führt keine Werkzeuge aus.

16.12.2026 · [Robins Scan-Prüfung](../../design-studio/prototype/produktstudio-gesamt/clickdummy.html#job=scan) zeigt einen vollständigen Beispielverlauf. Neue Aufträge erhalten beim Abschluss ein Gesprächsprotokoll. Die Zuordnung realer Arbeitsschritte, Dateiversionen und Belege zu einem Auftrag ist noch offen.
