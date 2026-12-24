# 89: Fastlane und Ticket-Autopilot

**What to build:** Der Ticket-Autopilot hält für eine Fastlane an und arbeitet ein Feature der Fastlane zuerst ab.

**Type:** task

**Blocked by:** 84, 87

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Eine angehaltene Session eines Tickets gilt nicht als hängengeblieben und läuft danach weiter.
  - Prüfung: review · Unit-Test · manual
- [ ] Tickets eines Features der Fastlane kommen zuerst; solange eines davon in Arbeit ist, ruht die übrige Arbeit.
  - Prüfung: review · Unit-Test · manual
- [ ] Stehen alle Tickets des Features in der Prüfspalte, geht sie weiter; ebenso, wenn keines mehr ohne Menschen weiterkommt.
  - Prüfung: review · Unit-Test · manual

## Comments

24.12.2026 · Aus dem Wunsch nach Fastlane, Stapel und mehreren Rechnern.
