# 01: Grenzen je Ebene

**What to build:** Welche Grenzen braucht ein Lauf ohne Aufsicht, und welche davon kann Minimap auf welcher Ebene durchsetzen, ohne in Claude Code einzugreifen?

**Type:** research

**Blocked by:** agent-harness/01

**Status:** needs-triage

[Spec](../spec.md) · [always-on-agents](../../always-on-agents/spec.md) · [workflows/14](../../workflows/issues/14-lokale-rechte-kosten-und-geheimnisse.md) · [agents-actors-and-personas/48](../../agents-actors-and-personas/issues/48-auftragsgrenzen.md)

## Abnahmekriterien

- [ ] Die Grenzen Zeit, Turns, Kosten und Kontext sind je Ebene als durchsetzbar, nur beobachtbar oder nicht möglich eingestuft, mit Quelle im Code oder im Anbietervertrag.
  - Prüfung: review · Tabelle mit Verweisen · manual
- [ ] Für den Autopilot ist entschieden, welche Grenzen über den Stopp hinaus gelten (Q28 ist seit 2026-12-18 für unbeaufsichtigte Läufe wieder offen), ob sie ab Werk gelten oder zuzuschalten sind, wie sie zum Ausschluss von Budgets in `kosten` stehen, und was beim Erreichen passiert. Ein Lauf darf nie still abbrechen. Status und Grund stehen als Wort da.
  - Prüfung: critical · Nutzer bestätigt das Verhalten · manual
- [ ] Die Autopilot-Läufe auf dem Rechner des Maintainers sind ausgewertet (nur Ergebnis, Start, Ende und Ticket, nach Freigabe durch den Nutzer; Experiment EXP-01 der Recherche): Wie viele liefen länger als eine Dauerschwelle? *Hängengeblieben* (Worktree ohne lebende Session) wird getrennt gezählt; Kosten stehen nicht in der Historie.
  - Prüfung: review · Zählung ohne Inhalte der Läufe · manual
- [ ] Die Grenzen bauen auf den vorhandenen Budgetmodellen auf (Workflow-Budget, Freigabe-Budget aus #111) statt ein viertes einzuführen. Für Terminal-Sessions ist geprüft, was nur als Stopp von außen geht (Spike: `--max-turns`, `--max-budget-usd` und Abbruch je Session-Art, Experiment EXP-09).
  - Prüfung: review · Tabelle mit Verweisen · manual
- [ ] Die Abgrenzung zu `kosten` (keine Budgets) und zu den M15-Hinweisen ist geklärt.
  - Prüfung: standard · Abschnitt in der Spec · manual

- [ ] Das Wort `limit-stopped` (DE „an Grenze gestoppt“, EN „stopped at limit“, Art der Grenze als Zusatz; entschieden in [03](03-laufende-zaehlen.md)) steht im Bauticket der Grenzen samt Katalogeintrag (`RUN_OUTCOMES`, Picklist, beide Kataloge).
  - Prüfung: standard · Bauticket nennt den Eintrag · manual

## Comments
