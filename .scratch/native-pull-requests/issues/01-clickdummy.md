# 01: Vom Arbeitsstand zum PR und zurück

**What to build:** Den bisherigen geführten Review in einen neuen Clickdummy mit zwei Arbeitsständen einbetten.

**Type:** prototype

**Status:** needs-triage

## Abnahmekriterien

- [ ] Start über den leeren Composer, getrennte Entwürfe, Agentenübergabe und Review bis zum Archiv im neuen Entwurf durchspielen.
- [ ] Einen Arbeitsstand neu anlegen, direkt im Composer schreiben und über Historie, PRs und Änderungen navigieren. Einen lokalen und einen GitHub-PR aus dem Sidepanel wieder öffnen.
- [ ] Im leeren Arbeitsstand einen PR anlegen und für den zweiten, parallelen PR einen zusätzlichen Worktree wählen.
- [ ] Von der gefilterten zur projektweiten Übersicht wechseln, ein Detail öffnen und mit erhaltener Auswahl zurückkehren.
- [ ] Den CSV-Fall geführt prüfen. Nach dem simulierten Merge bleiben Arbeitsstand, Haupt-Worktree und zweiter PR sichtbar.

## Comments

2026-12-21 · Die folgenden Beobachtungen betreffen den früheren Feature-Einstieg.


Grundlage sind die [Spezifikation](../spec.md) und der [Umsetzungsplan](../specs/umsetzung.md).

2026-12-15 · [Impeccable-Review und Nachprüfung](../research/pr-fluss/review.md). A bleibt auf Nutzerwunsch der Einstieg. B zeigt nach dem Ausfiltern des aktiven PRs den ersten Treffer oder leert die Detailfläche. Der Browserdurchlauf ist dokumentiert. Die visuelle Abnahme steht aus.

2026-12-15 · [Review und Redesign des Prüfablaufs](../research/pr-fluss/pruefablauf.md). Bei „Geführt prüfen“ am CSV-Beispiel testen, ob die Abweichung ohne Codelektüre erkennbar ist. Einen anderen Schritt aufklappen, zur Korrektur zurückkehren, erneut prüfen und freigeben. Vor dem Bestätigen des Merges muss erkennbar sein, dass der Zielbranch noch unverändert ist.

2026-12-21 · [Interview](../specs/entscheidungen.md), Fragen 1–110. [Neuer Clickdummy zum Arbeitsstand](../prototype/arbeitsstand/README.md). Visuelle Abnahme offen.
