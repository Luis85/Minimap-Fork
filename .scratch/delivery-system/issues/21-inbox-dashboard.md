---
stage: verify
---

# 21: Dashboard für den Nutzer aus dem Kanal

**What to build:** Ein Befehl macht aus dem Kanal eine HTML-Seite, auf der der Nutzer den Stand des Teams sieht und jede Arbeit nachvollziehen kann.

**Type:** task

**Status:** ready-for-agent

Plan: [Delivery System](../spec.md)

**Wortlaut des Nutzers (28.12.2026, Inbox):** „ich brauche ein deterministisches inbox dashboard das du mir aus dem delivery system daten erstellst. Ich brauche eine Übersicht um den Überblick zu behalten und Arbeit nachvollziehen zu können. Das Dashboard und die nötigen tools stimme bitte mit dem Product Owner ab damit sie in die nächste version aufgenommen werden. Du kannst die erstimplementierung jetzt selber bereits machen und dann dem PO übergeben“

**Wo:** `.claude/skills/session-channel/`: Daten aus `channel.mjs fortschritt --json --alles --commit`, Ordnen in `dashboard.mjs`, Zeichnen in `dashboard-page.mjs`.

**Grenzen:** Nur der Kanal, keine Tickets und keine Pull Requests. Die Seite schreibt nichts, lädt nichts nach und wird nicht von selbst veröffentlicht.

## Abnahmekriterien

- [ ] Derselbe Commit des Kanals ergibt Byte für Byte dieselbe Seite, unabhängig von der Uhr; Commit und Zeit stehen oben.
  - Prüfung: critical · Test · manual
- [ ] Oben steht, was auf den Nutzer wartet: nur offene Fragen und Aufträge an die Rolle mit `anlaufstelle`. Fehlt die Rolle oder `ENTSCHEIDUNGEN.md`, sagt die Seite das.
  - Prüfung: critical · Test · manual
- [ ] Jeder Auftrag zeigt seinen Zustand als Wort und beim Aufklappen alles, was darauf kam, mit Verweis auf den Beleg.
  - Prüfung: critical · Test und Blick in den Browser · manual
- [ ] Text aus dem Kanal wird nie zu Markup, Skript oder nachgeladener Adresse.
  - Prüfung: critical · Test mit bösartiger Nachricht · manual
- [ ] Eine Pause steht über allem, mit Grund.
  - Prüfung: standard · Test · manual
- [ ] Die Seite ist am Handy ohne seitliches Scrollen lesbar und lässt sich nach Rolle, Art und Text filtern.
  - Prüfung: standard · Browser bei 390 und 1180 Pixeln · manual

## Comments
