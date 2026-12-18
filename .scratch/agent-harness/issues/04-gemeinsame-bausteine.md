# 04: Gemeinsame Bausteine aus den Draft-PRs

**What to build:** Welche Bausteine und Regeln legen mehrere Bereiche und Draft-PRs je für sich fest, wer ist je Anliegen zuständig, und wo genügt eine gemeinsame Funktion an der Stelle, an der zwei Fassungen auseinanderlaufen?

**Type:** research

**Status:** needs-triage

[Bezug zu laufender Arbeit](../spec.md#bezug-zu-laufender-arbeit) · Draft-PRs #49, #61, #72, #75, #79, #100, #111 · Vorbild [always-on-agents/13](../../always-on-agents/issues/13-eine-regel-fuer-die-worktree-wahl.md)

## Abnahmekriterien

- [ ] Für jeden Kandidaten ist festgehalten, wo er heute spezifiziert ist und wie sich die Fassungen unterscheiden. Kandidaten sind Vorschlag und Bestätigung mit erneuter Prüfung, das ausgewählte Kontextpaket, die Zustellung genau einmal, die Trennung von Agent, Rolle, Anbieter-Session und Konto sowie das Belegen eines Tickets.
  - Prüfung: review · Tabelle Baustein → PR und Datei → Abweichung · manual
- [ ] Bekannte Abweichungen sind mitgezählt: always-on-agents/13 und /17 (Worktree-Wahl), workflows/24 (Ticket höchstens einmal beanspruchen) und die drei Budgetmodelle (Workflows, Inbox, #111). Für jede ist festgehalten, ob eine gemeinsame Funktion in einem Bereich sie schließt oder ob es eine bereichsübergreifende Änderung braucht (Experiment EXP-03 der Recherche).
  - Prüfung: review · Liste mit Ticket, Fassungen und Urteil · manual
- [ ] Je Baustein gibt es eine Empfehlung mit einem zuständigen Bereich: gemeinsamer Port im Hauptprozess, gemeinsames Schema in `src/shared` oder getrennt lassen, jeweils mit Grund. Ein Ordner `src/main/harness` ist nicht vorgesehen.
  - Prüfung: review · Empfehlung berücksichtigt `docs/architecture.md` · manual
- [ ] Die Verantwortlichen der PRs bekommen das Ergebnis als Kommentar. Kein PR wird von hier aus geändert.
  - Prüfung: critical · Nutzer gibt die Kommentare frei · manual

## Comments
