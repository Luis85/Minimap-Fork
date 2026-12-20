# 01: Clickdummy der Releases-Ansicht

**What to build:** Ein klickbarer Prototyp der Ansicht „Releases“ im Feature Backlog aus den echten Komponenten der App (Clickdummy-Werkbank): Liste, Seite eines Releases, Umfang wählen und „Veröffentlichen …“, zum Abnehmen vor den Tickets 04 und 05.

Plan: [Releases](../spec.md), D4, D5, D6, D9, D10, D11; Festlegungen 1, 2, 7.

**Type:** prototype

**Status:** ready-for-human

## Abnahmekriterien

- [ ] Der Clickdummy liegt unter `.scratch/releases/prototype/releases-ansicht/` nach `docs/howto/clickdummy.md` und startet mit `npm run clickdummy -- releases/releases-ansicht`.
  - Prüfung: standard · Werkbank startet ohne Fehler in der Konsole, Bau als eine HTML-Datei gelingt · manual
- [ ] Die Ansicht ist im Feature Backlog erreichbar, nicht als eigener Ribbon-Bereich (D6).
  - Prüfung: standard · Weg vom Feature Backlog zur Liste der Releases ist klickbar · manual
- [ ] Zustände mit Hash-Link: leere Liste, Liste mit offenen und veröffentlichten Releases, Seite eines offenen Releases, Umfang wählen (Epic, Feature, Ticket), Seite eines veröffentlichten Releases, ungültige Datei mit Grund, Diff vor dem Speichern, „Veröffentlichen …“ mit offenen Tickets (verschieben oder weglassen, D9).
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
