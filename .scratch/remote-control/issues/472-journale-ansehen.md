# 472: Journale am Handy und am Rechner ansehen

**What to build:** Der Nutzer öffnet das Journal einer Session aus dem Chat und findet alle Journale des Projekts an einem Ort, geordnet nach Art und Stand, mit Suche und Filter.

**Type:** task

**Blocked by:** 471

**Status:** needs-triage

Meldung: FB-170 · Verwandt: 471 (Journal führen), 451 (Umschalter der Ansichten im Backlog), 272 (Eventlog), 436 (Berichte)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Das journal kann zum Beispiel von einem Feedback Kanal geführt werden um eine geordnete Übersicht zu gewährleisten.“

**Nutzen:** Den Stand sehen, ohne den Agenten nach einer Übersicht zu fragen. Bisher entsteht sie als eigens gebauter Bericht, der danach veraltet.

## Annahmen

- Der Nutzer darf Einträge ändern und löschen, auch wenn die Session beendet ist. Das Ticket verlangt zuerst nur Lesen und Ändern einzelner Felder, etwa des Stands.
- Der Einstieg zu allen Journalen ist die Inbox: Dort hat jedes Journal einen Faden (474). Der Faden zeigt, was neu ist; die Ansicht hier ordnet, filtert und sucht.

## Abnahmekriterien

- [ ] Vor dem Bau: Ein Clickdummy zeigt bei 320 px Breite Liste, Eintrag und Einstieg aus Chat und Inbox, zusammen mit dem Faden aus 474, mit den Vorlagen „Logbuch“ und „Feedback“.
  - Prüfung: review · Clickdummy · Nutzer
- [ ] Hat eine Session ein Journal, führt aus dem Chat ein Tipp dorthin, und vom Journal einer zurück zur Session.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Einträge lassen sich nach Art und nach jedem Auswahlfeld filtern, nach Zeit sortieren und durchsuchen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Verweise auf Tickets, Pull Requests, Sessions und Dateien sind antippbar.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Schreibt der Agent, während die Ansicht offen ist, erscheint der Eintrag, ohne dass die Liste springt.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ändert der Nutzer einen Eintrag, erfährt der Agent beim nächsten Lesen davon und überschreibt es nicht.
  - Prüfung: critical · Integrationstest · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Nach FB-171 ist die Inbox der Einstieg.
