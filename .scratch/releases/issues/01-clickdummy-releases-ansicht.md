# 01: Clickdummy der Releases-Ansicht

**What to build:** Ein klickbarer Prototyp der Ansicht „Releases“ im Feature Backlog aus den echten Komponenten der App (Clickdummy-Werkbank): Planungsfläche mit Backlog und Bahnen je Release (D14), Seite eines Releases mit Freigabe, Pipeline, Release Notes und Nachbeobachtung (D18 bis D21), „Neues Ticket …“ im Release (D17) und „Veröffentlichen …“, zum Abnehmen vor den Tickets 04 und 05.

Plan: [Releases](../spec.md), D4, D5, D6, D9, D10, D11, D14 bis D21; Festlegungen 1, 2, 7; Use Cases UC1 bis UC11.

**Anforderungen:** A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A11

**Type:** prototype

**Status:** ready-for-human

## Abnahmekriterien

- [ ] Der Clickdummy liegt unter `.scratch/releases/prototype/releases-ansicht/` nach `docs/howto/clickdummy.md` und startet mit `npm run clickdummy -- releases/releases-ansicht`.
  - Prüfung: standard · Werkbank startet ohne Fehler in der Konsole, Bau als eine HTML-Datei gelingt · manual
- [ ] Die Ansicht ist im Feature Backlog erreichbar, nicht als eigener Ribbon-Bereich (D6).
  - Prüfung: standard · Weg vom Feature Backlog zur Liste der Releases ist klickbar · manual
- [ ] Zustände mit Hash-Link: keine Releases, Planungsfläche mit offenen und veröffentlichten Releases, Karte aus dem Backlog auf eine Bahn ziehen (Epic, Feature, Ticket; D14), gesammelte Änderungen mit Diff vor dem Speichern (D16), „Neues Ticket …“ im Release ohne Feature (D17), Seite eines offenen Releases mit Freigabe und Risiken (D18), Pipeline und Release Notes (D19, D20), Seite eines veröffentlichten Releases mit Nachbeobachtung (D21), ungültige Datei mit Grund, „Veröffentlichen …“ mit offenen Tickets (verschieben oder weglassen, D9).
  - Prüfung: standard · jeder Zustand öffnet sich über seinen Hash · manual
- [ ] Status, Fortschritt und Mehrfachzuordnung stehen als Wort: „geplant“, „in Arbeit“, „veröffentlicht“, „abgesagt“, „12 von 30 Tickets erledigt“, „in 2 Releases“, „nicht gefunden“ (D4, D10); keine Erklärtexte.
  - Prüfung: standard · jedes Wort ist im passenden Zustand zu sehen, auch ohne Farbe · manual
- [ ] Neue Texte stehen nur im Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`; der Clickdummy schaltet zwischen Deutsch und Englisch.
  - Prüfung: standard · beide Sprachen zeigen alle Texte ohne Lücke · manual
- [ ] Randfälle zuschaltbar: viele Releases, langer Umfang, ein Ticket in zwei offenen Releases.
  - Prüfung: standard · Schalter im Panel ändern die Ansicht · manual
- [ ] Der Nutzer hat den Clickdummy durchgeklickt; seine Entscheidungen stehen in der Spezifikation.
  - Prüfung: critical · Abnahme des Nutzers unter `## Comments` mit Datum · manual

## Comments

- 2026-12-20, angelegt aus dem Grilling (Spec D1 bis D11).
- 2026-12-24, Umfang erweitert nach den Entscheidungen D14 bis D21 (Planungsfläche mit Bahnen statt Liste).
- 2026-12-24, Clickdummy Runde 1: [README](../prototype/releases-ansicht/README.md) mit Hash-Links; `npm run clickdummy -- releases/releases-ansicht`. Abnahme durch den Nutzer steht aus.
- 2026-12-24, Abnahme Runde 1 durch den Nutzer (Luis85) über die [Review-Seite](https://claude.ai/artifact/LsXSUHw2fLDRD1MGbt2DMq) mit allen Zuständen als Bild: „Passt so“. Entschieden: D15 (Ziehen verschiebt), D22 (lose Tickets in einem eigenen Ordner), D23 (Freigabekriterien als Liste mit Ticket-Bezug); mit abgenommen: D24, D25. Der Clickdummy zeigt D22 und D23. Offen bleibt das Kriterium zu den Texten im Katalog: Sie stehen in `texte.ts` und ziehen beim Bau um. Abgehakt wird nach dem grünen CI-Lauf.
