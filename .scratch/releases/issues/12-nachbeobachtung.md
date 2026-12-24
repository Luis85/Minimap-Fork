# 12: Nachbeobachtung

**What to build:** Die Seite eines veröffentlichten Releases zeigt unter „Meldungen“, was danach zu ihm gemeldet wurde: die Tickets aus `follow_ups`; „Meldung zuordnen …“ fügt ein Ticket hinzu, nach dem Diff.

Plan: [Releases](../spec.md) · Entscheidungen D8, D21, D27; Festlegung 12. Clickdummy: Zustand `#veroeffentlicht` in `ReleaseSeite.vue`.

**Anforderungen:** A10

**Type:** task

**Blocked by:** 11

**Status:** ready-for-agent

Wartet auf 11 nur wegen der gemeinsamen Seite eines Releases.

## Abnahmekriterien

- [ ] Die Seite eines veröffentlichten Releases listet je Meldung Titel, Typ und Stand als Wort und nennt die Zahl der offenen; ein Ticket, das es nicht gibt, heißt „nicht gefunden“.
  - Prüfung: standard · Komponententest mit offenem, erledigtem und fehlendem Ticket · manual
- [ ] „Meldung zuordnen …“ sucht über die Tickets des Ordners und schreibt die Kennung nach dem Diff in `follow_ups`; ein schon zugeordnetes Ticket erscheint nicht doppelt (D27).
  - Prüfung: standard · Komponententest ordnet zu, sieht den Diff und einen Aufruf nur mit `follow_ups` · manual
- [ ] Eine Meldung lässt sich wieder entfernen, nach dem Diff. Von selbst kommt keine dazu.
  - Prüfung: standard · Komponententest entfernt eine Meldung · manual
- [ ] Ein offenes Release zeigt den Abschnitt nicht; sonst bleibt ein veröffentlichtes Release fest (D9).
  - Prüfung: standard · Komponententests für offenes und veröffentlichtes Release · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Status immer auch als Wort.
  - Prüfung: standard · Katalogtests bestehen, beide Sprachen ohne Lücke · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-24 · Geschnitten nach Runde 1 des Clickdummys (D14 bis D28); vom Nutzer zum Bau freigegeben („Alles Baubare“).
