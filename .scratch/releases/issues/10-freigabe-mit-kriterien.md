# 10: Freigabe mit Kriterien

**What to build:** Der Reiter „Freigabe“ der Seite eines Releases zeigt die Freigabekriterien mit Stand: mit Ticket kommt er von dort, ohne Ticket hakt man von Hand ab; Kriterien lassen sich hinzufügen und entfernen, jede Änderung nach dem Diff.

Plan: [Releases](../spec.md) · Entscheidungen D8, D18, D23; Festlegungen 3, 10. Clickdummy: Reiter „Freigabe“ in `ReleaseSeite.vue` (Zustand `#freigabe`).

**Anforderungen:** A6

**Type:** task

**Blocked by:** 08

**Status:** ready-for-agent

Wartet auf 08 nur wegen der gemeinsamen Seite eines Releases.

## Abnahmekriterien

- [ ] Eine reine Funktion in `src/shared/` gibt je Kriterium den Stand: mit Ticket „erfüllt“, wenn es erledigt ist, sonst seinen Stand wie im Umfang, „nicht gefunden“ für ein Ticket, das es nicht gibt; ohne Ticket `done`, fehlend offen (Festlegung 10).
  - Prüfung: standard · Unit-Tests je Fall · manual
- [ ] Der Reiter listet die Kriterien mit Titel, Ticket-Bezug und Stand als Wort und nennt die Summe („5 von 7 erfüllt“); der Reiter trägt die Zahl der offenen.
  - Prüfung: standard · Komponententest mit erfüllten, laufenden, offenen und nicht gefundenen Kriterien · manual
- [ ] Ein Kriterium ohne Ticket lässt sich abhaken und wieder öffnen; geschrieben wird `done` erst nach dem Diff (D8). Ein Kriterium mit Ticket hat kein Kästchen.
  - Prüfung: standard · Komponententest hakt ab, sieht den Diff und einen Aufruf nur mit `criteria` · manual
- [ ] „Kriterium hinzufügen …“ fragt Titel und wahlweise ein Ticket (Suche über die Tickets des Ordners); ein Kriterium lässt sich entfernen; beides nach dem Diff.
  - Prüfung: standard · Komponententests für Hinzufügen mit und ohne Ticket und für Entfernen · manual
- [ ] An einem veröffentlichten oder ungültigen Release ist die Liste nur zu lesen (D9).
  - Prüfung: standard · Komponententest ohne Kästchen und ohne „Kriterium hinzufügen …“ · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Status immer auch als Wort.
  - Prüfung: standard · Katalogtests bestehen, beide Sprachen ohne Lücke · manual
- [ ] Der Reiter ist in der echten App gegen den Clickdummy geprüft.
  - Prüfung: review · Screenshot unter `## Comments` · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-24 · Geschnitten nach Runde 1 des Clickdummys (D14 bis D28); vom Nutzer zum Bau freigegeben („Alles Baubare“).
