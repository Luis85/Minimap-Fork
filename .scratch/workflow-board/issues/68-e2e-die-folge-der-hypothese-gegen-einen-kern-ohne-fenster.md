---
stage: verify
---

# 68: E2E: die Folge der Hypothese gegen einen Kern ohne Fenster

**What to build:** Eine Journey führt die Folge „Ticket anlegen, Ticket verschieben, Board lesen“ über die CLI gegen einen Kern ohne Fenster aus und hält das Ergebnis der Hypothese im Plan fest.

**Type:** task

**Blocked by:** 67, agenten-zugriff/46, agenten-zugriff/47, agenten-zugriff/35

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 65, 67, 97

**Anforderungen:** A1, A3, A4

## Abnahmekriterien

- [x] Die Journey startet `minimap serve --folder` gegen ein eigenes Profil, legt ein Client-Token an, bekommt `control` über die Rückfrage (der Test antwortet am Pseudo-Terminal), legt ein Ticket an, verschiebt es und liest das Board. Kein Fenster wird gezählt.
  - Prüfung: critical · E2E in der CI unter Linux; nach `docs/e2e-teststrategie.md` und `docs/howto/e2e-journey.md` · manual
  - Beleg: test · tests/e2e/eigenschaften/ticketfolge-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-hypothesentest.md`; CI-Lauf 51898209646 grün · 8a920244b
- [x] Der Abschnitt „Ziel“ des Plans nennt danach für den ersten Wert das Ergebnis mit Datum und Commit, und ob ein Gesicht eigenen Code brauchte.
  - Prüfung: review · Zeile im Plan · manual
  - Beleg: test · tests/e2e/eigenschaften/ticketfolge-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-hypothesentest.md`; CI-Lauf 51898209646 grün · 8a920244b
- [x] Ist die Hypothese widerlegt, meldet das Ticket das dem Nutzer in seinen Kommentaren und im Plan; es ändert keine anderen Tickets (Stopp-Regel).
  - Prüfung: review · Kommentar und Zeile im Plan · manual
  - Beleg: test · tests/e2e/eigenschaften/ticketfolge-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-hypothesentest.md`; CI-Lauf 51898209646 grün · 8a920244b

## Comments

2026-12-26, Ergebnis: Die Hypothese ist nicht widerlegt (Journey im Commit `dcd16be9f`, `tests/e2e/eigenschaften/board-ohne-fenster.e2e.mjs`, seither `ticketfolge-ohne-fenster.e2e.mjs`: Der Fall mit dem ersten Fenster muss zuerst laufen). Die Folge läuft über die CLI ohne Fenster, mit und ohne Anzeige; ohne Zustimmung im Terminal scheitert sie am Anlegen (`no-access`). CLI und MCP brauchten keinen Code neben den Katalogeinträgen; Fundstellen, Unterschiede und was der Lauf nicht zeigt, stehen im Plan unter „Ziel“. Das Urteil über Phase 2 trifft der Nutzer (E110).

- Eine Eigenschaft, kein Job: Den Auslöser setzt ein Terminal, wie bei den übrigen Fällen „ohne Fenster“.
- Gelaufen nur lokal unter Linux; die CI steht aus.
- 2026-12-26, Haken nach „frei“ des Reviews (`8a920244b`, CI-Lauf 51898209646 grün, nur Linux). Alle Kriterien belegt.
- 2026-12-26 (Entscheidung des Nutzers, `wb68-lesart`): E299: Der Test zählt als bestanden, obwohl das Fenster für dieselben drei Operationen noch eigene Wege nutzt; die Schritte 5 bis 11 dürfen beginnen. Voraussetzung war der grüne CI-Lauf unter Linux (51898209646). Die offene CI und das offene Urteil aus den Einträgen darüber sind damit erledigt. Braucht eine weitere Operation für CLI oder MCP eigenen Code neben ihrem Katalogeintrag, hält deren Ticket an, und der Nutzer wird gefragt.
