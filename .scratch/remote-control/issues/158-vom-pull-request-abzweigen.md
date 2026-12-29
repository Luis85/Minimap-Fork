# 158: Vom Pull Request in einen neuen Branch abzweigen

**What to build:** Von einem Pull Request aus beginnt ein Chat in einem neuen Branch auf dessen Stand. Der neue Pull Request entsteht erst mit Änderungen und nimmt den vorigen als Basis.

**Type:** task

**Blocked by:** 249, 250

**Status:** ready-for-agent

Verwandt: 13 (Session zu einem Pull Request), 309 (Pull Requests auf der Karte) · Herkunft: Entwurf zu #385, Anforderung A4

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Teil 1b der Etappe „Chatbaum“, vom Nutzer am 27.12.2026 als zweite Lieferung angenommen. Heute arbeitet eine Session am Pull Request immer in dessen eigenem Branch.

## Abnahmekriterien

- [ ] Am Pull Request und im Backlog gibt es neben dem Chat am selben Branch den Weg „Abzweigen“. Der Chat arbeitet in einem neuen Branch in eigenem Worktree, der genau auf dem gezeigten Commit beginnt.
  - Prüfung: critical · Test mit echtem Git
- [ ] Branch, Worktree und Pull Request, von denen abgezweigt wird, bleiben unverändert.
  - Prüfung: critical · Test mit echtem Git
- [ ] Ohne Änderungen entsteht kein Pull Request. Mit Änderungen öffnet das Blatt aus 249, der vorige Pull Request ist als Basis vorgewählt.
  - Prüfung: critical · Unit- und Komponententest
- [ ] Commits des vorigen Pull Requests gelten hier nicht als fremd, andere fremde Commits weiterhin.
  - Prüfung: critical · Test mit echtem Git
- [ ] Hat sich der Pull Request seit dem Anzeigen bewegt, sagt das Handy das vor dem Start.
  - Prüfung: standard · Unit-Test
- [ ] Ein wiederholter Auftrag, auch nach einem Neustart, legt keinen zweiten Branch an.
  - Prüfung: critical · Unit-Test
- [ ] Bei 390 und 320 px bedienbar, Ziele mindestens 44 px, auf Deutsch und Englisch.
  - Prüfung: standard · Test im Browser · Nutzer

## Comments

- 27.12.2026, Projektleitung: Angelegt und freigegeben für Etappe 1, Lieferung 1b, nach 250.
- 27.12.2026, Projektleitung: **Sprache, vom Nutzer entschieden:** Auch in Chat und Mindmap heißt es „Arbeit“ statt „PR“ oder „Pull Request“, wie im Backlog (323). Das gilt für alle Beschriftungen aus diesem Ticket; Wörter in Anführungszeichen oben sind entsprechend zu lesen. Den genauen Wortlaut zeigt der Clickdummy.
