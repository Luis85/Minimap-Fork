# 465: Über der Liste im Backlog steht wieder eine Zeile zum Abgleich

**What to build:** Die Zeile zum Abgleich und Laden über der Liste entfällt. Dass etwas lädt, zeigt allein das sich drehende Zeichen oben rechts.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-167 · Verwandt: 280 (Abgleich im Kopf, hatte die Zeile schon entfernt), 374 (Laden sagt, worauf es wartet), 355 (Zeichen dreht sich auch im Hintergrund), 379 (Hinweis in der Titelleiste), 337 (Übersicht hinter dem Zeichen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 30.12.2026: „die sync status / loading row im backlog oberhalb der items stört. Ist auf dieser seite nicht nötig, der loading indicator oben rechts reicht“

Über den Einträgen steht dauernd eine eigene Zeile, mit „Letzter Abgleich …“ oder dem, worauf die Liste gerade wartet.

## Was passieren sollte

Die Liste beginnt direkt unter den Filtern. Nur das Zeichen oben rechts zeigt, dass geladen wird.

**Nutzen:** Mehr Platz für die Arbeit und keine Zeile, die sich über ihr ständig ändert.

## Schritte zum Nachstellen

1. Am Handy das Backlog eines Projekts öffnen.
2. Zwischen den Filtern und dem ersten Eintrag steht die Zeile zum Abgleich.
3. Oben rechts auf Abgleichen tippen: Das Zeichen dreht sich, und die Zeile sagt zusätzlich, worauf gewartet wird.

## Ursache

**Belegt** (nur gelesen, Stand `origin/feature/idee-bis-backlog`):

- `PullList.vue` zeigt `SyncLine.vue` immer, sobald es eine Liste gibt, mit fester Mindesthöhe von 44 Pixel, auch wenn nichts zu sagen ist.
- 280 hatte diese Zeile auf Wunsch des Nutzers entfernt. Mit 374 (`18a31380c0`) kam sie für alle Fälle an fester Stelle zurück, damit beim Laden nichts verrutscht.
- Das Zeichen oben rechts dreht sich schon beim verlangten Abgleich und beim Laden von selbst (`PullsTop.vue`, 355). Die Zeile sagt also dasselbe ein zweites Mal.

## Abnahmekriterien

- [ ] Zwischen Filtern und erstem Eintrag stehen weder Alter noch Ladehinweis, und es bleibt kein leerer Platz. Das gilt für „Arbeit“ und „Features“.
  - Prüfung: critical · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Beim verlangten Abgleich und beim Laden im Hintergrund dreht sich nur das Zeichen oben rechts. Die Liste verschiebt sich vor, während und nach dem Laden nicht.
  - Prüfung: critical · Komponententest, Test im Browser · Nutzer
- [ ] Probleme gehen nicht verloren: Scheitert das Laden oder der Abgleich oder gab es noch nie einen, steht das kurz im Kopf, mit „Erneut“, wo es hilft. Kopf und Liste behalten dabei ihre Höhe. Ist das Problem behoben, verschwindet der Hinweis.
  - Prüfung: critical · Komponententest je Fall
- [ ] Beim allerersten Laden ohne gemerkte Liste bleibt der heutige Ladezustand in der leeren Seite.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören Beginn und Ende des verlangten Abgleichs weiterhin und erfahren am Zeichen, von wann der Stand ist.
  - Prüfung: standard · Komponententest

## Comments

- 30.12.2026, Feedback: Angelegt als neues Ticket, weil 280 und 374 schon gebaut sind. Annahmen: Auch das Alter „Letzter Abgleich …“ entfällt auf der Seite; Fehler bleiben sichtbar, aber im Kopf. Die Regel aus 374 gilt auf anderen Seiten weiter.
- 30.12.2026, Projektleitung: Freigegeben, nach dem Merge von #372 und vor 0.1.0, zusammen mit 351, 353, 356, 384 und 436. Die Hinweise auf Fehler ziehen im selben Schritt in den Kopf.
