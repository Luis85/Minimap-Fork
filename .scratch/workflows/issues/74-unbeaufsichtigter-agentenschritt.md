---
stage: build
---
# 74: Unbeaufsichtigter Agentenschritt im Worktree des Pull Requests

**What to build:** Ein eingeschalteter Autopilot startet seine Session ohne Klick im Worktree des Pull Requests, nur mit den freigegebenen Rechten.

**Type:** task

**Blocked by:** 72

**Status:** ready-for-agent

Plan: [Autopiloten](../specs/autopiloten.md)

## Abnahmekriterien

- [ ] Fehlt der Worktree, legt Minimap ihn vom Branch des Pull Requests an; ein vorhandener mit fremden Änderungen bleibt unberührt.
  - Prüfung: review · Unit-Test · manual
- [ ] Je Pull Request arbeitet höchstens ein schreibender Lauf; ein von anderen beanspruchter startet nichts.
  - Prüfung: review · Unit-Test · manual
- [ ] Die Session hat nur die beim Einschalten gezeigten Rechte. `gh pr merge` und das Merge-Werkzeug von GitHub sind gesperrt, andere Wege untersagt ihr Auftrag.
  - Prüfung: review · Unit-Test · manual
- [ ] Ausschalten startet nichts Neues und lässt laufende Sessions bestehen.
  - Prüfung: standard · Unit-Test · manual

## Comments

23.12.2026 · Aus dem Wunsch nach mehreren Autopiloten je Projekt.

23.12.2026 · Gebaut, Prüfung am Ende. Ein Lauf durch ein Ereignis arbeitet unbeaufsichtigt im Worktree des Pull Requests; wann ein Ereignis startet, wartet oder verfällt, steht in `docs/workflows.md` („Unbeaufsichtigter Lauf an einem Pull Request“). Belegt durch Unit-Tests mit Ersatz für GitHub und Session, der Worktree mit echtem Git in Wegwerf-Repositories. Offen: die Prüfung an einem echten Pull Request in der laufenden App (`manual` bei jedem Kriterium); ein lokaler Branch kann älter sein als der Pull Request, weil Minimap hier nichts holt; die Verweigerung des Merges ist eine Befehlsliste und kein vollständiger Schutz.

23.12.2026 · Nacharbeit: Vor dem ersten Schritt holt Minimap den Branch des Pull Requests und spult ihn vor, wenn er zurückliegt, nie in einem Worktree des Nutzers; damit ist der offene Punkt „lokaler Branch kann älter sein“ erledigt. Zurück, auseinandergelaufen, nicht zu holen und ein gesperrtes Flag in den eigenen Argumenten haben je einen eigenen Grund. Belegt mit echtem Git und einem lokalen Bare-Repository als `origin`. Offen für 77: Ist der Branch nach dem Merge auf GitHub gelöscht, scheitert das Holen (`fetch-failed`), auch beim Wiederholen.

24.12.2026 · Echter Lauf an Pull Request 349: Ohne Worktree legte Minimap ihn vom geholten Stand des Pull Requests an. Einen vorhandenen, den es nicht selbst angelegt hatte, ließ es unberührt und meldete „Der Branch liegt in deinem Worktree hinter GitHub zurück“.

25.12.2026 · Das Kriterium zum Merge ist mit dem Nutzer eingegrenzt. Vorher hieß es „kann nicht mergen“. Gesperrt sind nur zwei Wege; `gh api` oder ein Push auf den Zielbranch blieben technisch möglich, und weitere Sperren einzelner Befehle ließen sich ebenso umgehen. Den sicheren Schutz geben die Regeln des Zielbranches auf GitHub.
