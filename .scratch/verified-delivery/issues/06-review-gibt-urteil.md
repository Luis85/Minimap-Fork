# 06: Review gibt ein Urteil, statt das Ticket zu schließen

**What to build:** Die eingebaute Vorlage „Review“ liefert ein Urteil für `## Comments` und lässt das Ticket in der Prüfspalte; dieselbe Regel gilt in `docs/agents/issue-tracker.md` dieses Repos und in der Vorlage der Einrichtung, sodass nur der Mensch schließt.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die eingebaute Vorlage „Review“ (`src/shared/workflow/builtin-templates.ts`, de und en) bittet, jedes abgehakte Kriterium und seinen Beleg selbst zu prüfen und das Ergebnis als `- <Datum>, Review: abnehmen — <Begründung>` oder `- <Datum>, Review: zurückgeben — <Begründung>` für `## Comments` zurückzugeben; sie setzt weder `resolved` noch `stage` (Q4, Q14).
- [ ] `docs/agents/issue-tracker.md`, Abschnitt „When reviewing“ und „Closing implementation tickets“, beschreibt „Urteil statt Schließen“; „Everything holds: set `**Status:** resolved`“ entfällt für Review-Sessions (Q15).
- [ ] Die Vorlage der Einrichtung (`src/shared/setup/content/<sprache>/issue-tracker.md`, de und en) folgt derselben Regel; ihre `templateVersion` steigt.
- [ ] `GLOSSARY.md`, **Spalte**: „eine Review-Session oder der Nutzer schließt es“ wird zu „eine Review-Session gibt ein Urteil, der Nutzer schließt es“.
- [ ] Das Urteil ist im Format so festgelegt, dass `verified-delivery/04` es lesen kann (reine Funktion in `src/shared/workflow/`, mit Unit-Tests).
- [ ] Unit-Tests für Vorlagen und Einrichtung angepasst.
- [ ] Für die unabhängige Review aus [09](09-unabhaengige-review.md) bleibt die Session selbst schreibgeschützt. Ihr Urteil kann im Format aus Q14 übernommen werden, ohne ihr das Bearbeiten des Tickets zu erlauben.

## Comments
