# 336: Idee und Abgleich stehen im Kopf jeder Hauptseite

**What to build:** Startseite, Chats, Backlog, Inbox und Einstellungen haben oben rechts immer dieselben zwei Zeichen: Abgleich und Idee. Unterseiten zeigen sie nicht, sondern melden an derselben Stelle ihre eigenen Werkzeuge an. Im offenen Chat ändert sich nichts.

**Type:** task

**Status:** needs-triage

Meldung: FB-124 · Verwandt: 280 (Abgleich klein im Kopf), 317 (alles zuklappen), 334 (Reihenfolge der unteren Leiste), 337 (Übersicht hinter dem Abgleich), 338 (neues Projekt)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „idee icon und sync indicator sollen auf jeder Seite zusehen sein. Auf der Projekt übersicht startet der idee button einen modal für ein neues projekt, auf den projekt seiten die neue idee view […] Auf chat detail seiten ändert sich nichts. Sync und Idee button mur auf Hauptseiten. Unterseiten registrieren dort ihre eigenen tools.“

**Nutzen:** Eine Idee ist von überall mit einem Tipp festgehalten, ohne erst ins Backlog zu wechseln. Die Zeichen stehen immer am selben Ort.

## Befund

**Belegt** (nur gelesen):

- Beide Knöpfe gibt es nur im Backlog (`PullList.vue`). Startseite, Chats, Inbox und Einstellungen haben rechts im Kopf nichts.
- Alle Ansichten nutzen denselben Kopf (`ScreenTop.vue`); `root` kennzeichnet die Hauptseiten. Die Werkzeuge rechts füllt jede Ansicht selbst über den Slot `end`.
- Die Ansicht für eine neue Idee ist vorhanden (`NewSession.vue` mit `idea`) und wird heute über den Reiter Backlog geöffnet.
- Unterseiten mit eigenen Werkzeugen gibt es schon: Archivieren in der Inbox, das Menü eines Features, der Weg zur Mindmap am Dokument.

## Abnahmekriterien

- [ ] Alle fünf Hauptseiten zeigen rechts im Kopf Abgleich und Idee, in dieser Reihenfolge und an derselben Stelle. Beim Wechsel des Reiters springen sie nicht.
  - Prüfung: review · Komponententest je Seite, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Eigene Werkzeuge einer Hauptseite, heute „Alles zuklappen“ im Backlog, stehen links davon.
  - Prüfung: standard · Komponententest
- [ ] Ist ein Projekt gewählt, öffnet „Idee“ auf Chats, Backlog, Inbox und Einstellungen die vorhandene Ansicht für eine neue Idee mit diesem Projekt. „Zurück“ führt auf die Seite, von der man kam.
  - Prüfung: standard · Komponententest je Seite
- [ ] Auf der Startseite öffnet „Idee“ das Blatt für ein neues Projekt (338). Bis 338 da ist, fehlt der Knopf dort; er führt nie ins Leere.
  - Prüfung: standard · Komponententest
- [ ] Hat das Gerät kein Recht, etwas zu starten, oder fehlt die Verbindung, ist „Idee“ erkennbar gesperrt.
  - Prüfung: standard · Komponententest je Fall
- [ ] Unterseiten zeigen weder Abgleich noch Idee. Ihre Werkzeuge melden sie an einer gemeinsamen Stelle an, mit Zeichen, Beschriftung für Vorleser und Zustand; Größe und Abstand kommen vom Kopf.
  - Prüfung: critical · Review, Komponententest anhand von zwei Unterseiten
- [ ] Der offene Chat sieht aus und verhält sich wie vorher, mit Kontextanzeige und Menü.
  - Prüfung: standard · vorhandene Tests, Bildvergleich
- [ ] Name, Stand und Hinweis auf andere Projekte bleiben bei 320 Pixel lesbar; der Kopf wird dadurch nicht höher.
  - Prüfung: review · Bilder bei 320 Pixel, deutsch und englisch

## Comments

- 28.12.2026, Feedback: Annahme: „Hauptseiten“ sind die fünf Reiter der unteren Leiste, „Projektseiten“ davon alle außer der Startseite. Der Abgleich behält hier zunächst sein Verhalten aus 280; was er künftig anzeigt und öffnet, steht in 337.
- 28.12.2026, Projektleitung: Angenommen, nach dem Umbau früh und zusammen mit 335. Betrifft nur die Handyseite, nicht den App-Rahmen am Rechner.
- 30.12.2026, Feedback: Der Nutzer möchte den Knopf im Backlog je Ansicht einstellen (454). Hier bleibt es bei „Idee“ auf jeder Hauptseite; beim Bau bitte Zeichen und Ziel als Angabe je Seite führen, damit 454 nur die Angabe für das Backlog ändert.
