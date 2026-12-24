# 71: Bibliothek: Anforderungen schreiben

**What to build:** Der Plan der Bibliothek bekommt Anforderungen mit IDs: welche Basis-Komponenten und Dienste es gibt, was sie sichern und wie Erweiterungen sie bekommen; danach werden die Bau-Tickets geschnitten.

**Type:** task

**Blocked by:** 70

**Status:** ready-for-human

Plan: [Komponenten-Bibliothek des Rahmens](../specs/komponenten-bibliothek.md) · Lösung · Entscheidungen 1, 3, 4, 5

Skill: `define-requirements`, mit dem Nutzer. Blockiert Ticket 43 (Wirt des Rahmens) und die Umstellung der Bereiche.

## Abnahmekriterien

- [ ] Der Plan hat Anforderungen mit IDs, je mit Quelle und Prüfung; sie decken die Naht zum Schwesterplan (A22): Dienste für Dialog, Hinweis und Fehler, die Liste der Basis-Komponenten und was aus den 12 Dateien in `components/ui/` wird.
  - Prüfung: review · `npm run wertstrom:spur` meldet keine fehlenden Anforderungen · manual
- [ ] Die offenen Fragen des Plans sind beantwortet oder als Frage an den Nutzer gestellt: was „Enterprise-Software“ als Maß heißt, Komponente gegen CSS-Klasse, welche Regel in `docs/architecture.md` sich ändert.
  - Prüfung: review · Abschnitt „Offene Fragen“ nachgeführt · manual
- [ ] Die Bau-Tickets sind mit `slice-tickets` geschnitten, und die Tickets 43 und 45 bis 60 verweisen auf sie.
  - Prüfung: standard · `npm run wertstrom:spur` meldet keine Muss-Anforderung ohne Ticket · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „Komponenten-Bibliothek des Rahmens“.
