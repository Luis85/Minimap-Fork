---
stage: build
---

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
- 2026-12-25 · gebaut in Welle 10 (Commits 7b2f17307, 62dfa1f55, e34da9563, 371218f8c), Prüfung am Ende. Auf 371218f8c grün: `quality:change`, `check:push -- --voll` (Einstieg unverändert 362.246 Bytes); `check:fast -- 991f67be9` mit Exit 1: 23.011 bestanden, zwei fremde Zeitüberschreitungen (`ProjectMapPage.test.ts`, `ProductStudio.test.ts`), allein wiederholt 14 von 14 grün. Live geprüft bei 1280 und 1030 px (suchen, Diff, „Zurück“, speichern, entfernen), Bilder vor den letzten beiden Commits, noch nicht im Ticket. „Meldungen“ ist ein Reiter, nur am veröffentlichten Release; Dialogarten `assign-follow-up`, `remove-follow-up`; die Ticketsuche heißt jetzt `ReleaseTicketSearch.vue` und dient Kriterien und Meldungen. Der Hauptprozess ließ an einem veröffentlichten Release schon nur `followUps` und die Release Notes zu. Abweichungen vom Clickdummy: Reiter heißt „Meldungen“ statt „Nachbeobachtung“; nicht am abgesagten Release; „1 von 3 offen“ statt „3 Meldungen“; Typ und Stand mit den Wörtern des Boards. Entscheidungen: offen heißt nicht erledigt und nicht verworfen, „nicht gefunden“ zählt nicht als offen; jede Änderung einzeln nach ihrem Diff; Entfernen nimmt jede Nennung. Katalog: `problems.fields.follow_ups` heißt jetzt „Meldungen“. Offen: derselbe danebengehende Klick bei offener Trefferliste vermutlich auch in „Kriterium hinzufügen …“ (10), Bilder ins Ticket, CI.
