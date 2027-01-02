# 436: Unter „Berichte“ stehen nur Berichte

**What to build:** Minimap unterscheidet Bericht, Dokument und Clickdummy. Die Liste „Berichte“ auf der Startseite zeigt nur noch Berichte.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-150 · Verwandt: 143 (Berichte am Handy), 144 (Clickdummys am Handy), 255 (Abschnitt „Erstellt“), 437 (Artefakte in der Inbox)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

„Wenn der Agent einen neuen Report oder Dokument oder Clickdummy mit Minimap erstellt, taucht das Item auf der Startseite unter Reports auf. Da finde ich gerade alles, das soll so nicht sein. Ich möchte dort nur reports sehen.“ (29.12.2026)

**Nutzen:** Wer einen Bericht sucht, findet ihn, ohne an Entwürfen vorbeizublättern.

## Befund

**Belegt** (nur gelesen, 29.12.2026):

- Die Liste filtert schon auf den Zweck `report` (`PageList.vue`). Minimap kennt aber nur drei Zwecke: Entscheidung, Quiz und Bericht (`purposes.ts`).
- Eine eigene Seite ohne Frage bekommt ohne weitere Angabe den Zweck `report` (`defaultPurpose`, so entschieden mit 144). Darum stehen Clickdummys und Dokumente unter „Berichte“.
- Ob eine Seite ein Bericht aus Bausteinen oder eine eigene Seite ist, weiß der Rechner beim Öffnen (`report` oder `drawn`), nennt es in der Liste aber nicht.

## Abnahmekriterien

- [ ] Jede Seite hat eine Art: Bericht, Dokument oder Clickdummy. Der Agent nennt sie beim Anlegen; ohne Angabe gilt eine eigene Seite nicht mehr als Bericht.
  - Prüfung: critical · Vertragstest je Inhaltstyp, mit und ohne Angabe · standard
- [ ] „Berichte“ zeigt nur Berichte, auf der Startseite und überall sonst, wo die Liste steht.
  - Prüfung: standard · Komponententest mit allen drei Arten · Nutzer
- [ ] Vorhandene Seiten werden beim Lesen richtig eingeordnet: Berichte aus Bausteinen bleiben Berichte, eigene Seiten nicht. An gespeicherten Seiten ändert sich nichts.
  - Prüfung: critical · Test mit einem Bestand von vorher · standard
- [ ] Nichts geht verloren: Dokumente und Clickdummys bleiben unter „Erstellt“ im Chat (255) erreichbar, auch bevor 437 fertig ist.
  - Prüfung: critical · Komponententest
- [ ] Zeichen und Wort der Art stehen an Karte, Zeile und Kopf der Seite, in Deutsch und Englisch.
  - Prüfung: standard · Komponententest, Bilder
- [ ] App und Server zeigen dasselbe. Die Anleitung für Agenten nennt die Arten mit je einem Beispiel.
  - Prüfung: standard · Vertragstest, review

## Comments

- 29.12.2026, Feedback: angelegt aus FB-150.
- 29.12.2026, Projektleitung: Freigegeben. Nach dem Merge von #372, vor 0.1.0, im gemeinsamen Pull Request mit 351, 353, 356 und 384. Nicht in #372.
