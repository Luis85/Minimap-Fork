# 22: `pull-requests.inspect` nennt die Anfragegrenze von GitHub

**What to build:** Nimmt GitHub keine Anfragen mehr an, nennt `pull-requests.inspect` `rate-limit` statt `offline`, im Fenster wie für Agenten.

**Type:** bug

**Blocked by:** 14

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97

**Anforderungen:** A5

Bleibt die Antwort zu einem Pull Request aus, fragt `inspect` in `src/main/adapters/github-cli/pr-remote.ts` nur `gh auth token` (`unreachable`) und sagt mit hinterlegtem Zugang immer `offline`. Den wirklichen Grund kennt `gh` schon: `command.ts` erkennt `rate-limit` (`failureReason`) und reicht ihn über das dritte Argument von `GitHubCall` weiter. Die CI-Läufe nutzen ihn seit [14](14-pull-requests-lesen-liste-einzelheiten-und-ci-laeufe.md) (`why` in `actions.ts`), die Einzelheiten nicht. Folge: Der Mensch sucht einen Fehler in seinem Netz, und ein Agent versucht es sofort wieder, statt zu warten.

Der Grund `rate-limit` steht schon in den Gründen eines Pull Requests, und das Fenster hat einen Satz dafür („Anfragegrenze von GitHub erreicht.“). Es ändert sich, welcher Satz dort erscheint; darum ein eigenes Ticket und nicht ein Teil von 14.

## Abnahmekriterien

- [ ] Nimmt GitHub keine Anfragen mehr an, antwortet `pull-requests.inspect` mit `rate-limit`: neben einem lokalen Vergleich als `remoteProblem`, ohne ihn als Grund. Ohne Netz bleibt es `offline`, ohne Anmeldung `signed-out`.
  - Prüfung: standard · Test je Grund, mit und ohne lokalen Vergleich, für Fenster und CLI · manual
- [ ] Der Grund stammt aus dem Aufruf, der scheiterte; ein weiterer Aufruf von `gh` ist dafür nicht nötig.
  - Prüfung: standard · Test zählt die Aufrufe von `gh` · manual
- [ ] Das Fenster zeigt an derselben Stelle wie bisher den vorhandenen Satz zur Anfragegrenze, in beiden Sprachen.
  - Prüfung: standard · Komponententest der Einzelheiten · manual
- [ ] Ob Abgleich, Anspruch und Schreiben bei der Anfragegrenze denselben Grund nennen, ist geprüft; was abweicht, steht unter `## Comments`.
  - Prüfung: review · Kommentar im Ticket · manual

## Comments

- 2026-12-27: Angelegt aus den Grenzen von 14 (Empfehlung vom selben Tag, dort nicht gebaut). Für die Triage: ob die Änderung am Satz im Fenster gewünscht ist. **Empfehlung:** ja, denn der heutige Satz „Plattform nicht erreichbar.“ ist in diesem Fall falsch.
- 2026-12-27, von der Leitung beantwortet: Ja, auch der Satz im Fenster nennt die Anfragegrenze.
