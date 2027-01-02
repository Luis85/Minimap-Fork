---
stage: verify
---

# 238: Ein Agent verknüpft seine Session mit dem, woran er arbeitet

**What to build:** Ein Agent verknüpft seine eigene Session mit Epics, Features, Tickets, Pull Requests, Arbeitsständen, Branches, Worktrees und Repositorys, sieht diese Verknüpfungen und löst sie wieder.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-042 · Verwandt: 239 (Ereignisse der Verknüpfungen abonnieren), 237 (Worktree und Arbeitsstand sehen), 13 (Session zu einem Pull Request), 211 (Agent zweigt ab), sessions/54, 55 und 60 (Ticket und Feature verknüpfen), kosten/13 (Session am Epic)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „agents müssen in der lage sein epics/tickets/features/prs/arbeitsstände/branches/worktrees/repos mit der session verknüpfen zu können und auf relevante ereignisse ihrer verknüpfungen subscriben können“

**Nutzen:** Der Agent weiß selbst am besten, woran er gerade arbeitet. Verknüpft er das, findet der Nutzer von der Session zur Sache und zurück, ohne von Hand zuzuordnen.

## Befund

**Belegt** (Code, Tickets und Katalog der laufenden App gelesen):

- Unter `src/shared/agent-api/operations/` gibt es kein Werkzeug zum Verknüpfen. Für den eigenen Chat gibt es nur Umbenennen, Abzweigen, Abonnieren und Wecken nach Plan.
- Verknüpfen kann heute der Mensch oder die App, je Art mit eigener Ablage:

| Ziel | Heute | Ablage |
| --- | --- | --- |
| Ticket, Feature | im Dialog, beim Start, durch Ziehen | `sessions:` im Kopf der Datei, im Repository |
| Epic | nur beim Start aus dem Epic | `epic-sessions.json`, nur auf dem Rechner |
| Pull Request | beim Start oder über den Worktree | `pr.sessions` in der Akte, im Repository |
| Arbeitsstand (Work Context, siehe Glossar) | als Schreibziel, höchstens einer | Bestand der Arbeitsstände |
| Branch, Worktree, Repository | keine ausdrückliche Verknüpfung gefunden, nur der Arbeitsordner | – |

- Nach sessions/55 hängt eine Session an einem Ticket oder Feature; ein neues Ziel ersetzt das alte.

## Vorschlag

Ein Werkzeug für den eigenen Chat mit drei Aufgaben: verknüpfen, auflisten, lösen. Es schreibt in die vorhandenen Ablagen und legt nur für Branch, Worktree und Repository eine neue an, auf dem Rechner und nicht im Repository.

| Stufe | Ziele |
| --- | --- |
| 1 | Ticket, Feature, Epic, Pull Request |
| 2 | Branch, Worktree, Arbeitsstand |
| 3 | weitere Repositorys, die als Projekt in Minimap offen sind |

## Abnahmekriterien

- [x] Ein Agent verknüpft seine Session mit jedem Ziel der jeweiligen Stufe über dessen Kennung, sieht alle Verknüpfungen in einer Liste und löst jede einzeln.
  - Prüfung: standard · Unit-Test je Art
- [x] Das Werkzeug wirkt nur auf den eigenen Chat. Eine andere Session ist nicht wählbar.
  - Prüfung: critical · Unit-Test
- [x] Eine Session kann an mehreren Zielen verschiedener Art hängen. Wo heute nur eines erlaubt ist (Ticket oder Feature, Schreibziel), erfährt der Agent, was ersetzt würde, und ersetzt nur ausdrücklich. (Seit 536 stehen Tickets und Features nebeneinander; nur ein Schreibziel wird noch ersetzt.)
  - Prüfung: critical · Unit-Test
- [x] Was der Mensch verknüpft hat, löst oder ersetzt ein Agent nicht ohne Rückfrage.
  - Prüfung: critical · Unit-Test
- [x] Verknüpfen gibt keine neuen Rechte: weder auf Dateien noch auf einen Arbeitsstand oder ein anderes Repository. Ein Chat, der nur lesen darf, schreibt dabei keine Datei des Projekts.
  - Prüfung: critical · Unit-Test
- [x] Ein unbekanntes, fremdes oder nicht offenes Ziel wird mit Grund abgelehnt, ohne zu verraten, ob es außerhalb der eigenen Projekte existiert.
  - Prüfung: critical · Unit-Test
- [x] Derselbe Aufruf zweimal ergibt eine Verknüpfung. Eine gleichzeitige Änderung derselben Datei geht nicht verloren.
  - Prüfung: critical · Unit-Test
- [x] Verknüpfungen überstehen Neustart und Fortsetzen der Session unter neuer ID. Ist das Ziel gelöscht, umbenannt oder gemergt, steht das dabei, statt dass die Verknüpfung still verschwindet.
  - Prüfung: critical · Unit-Test je Fall
- [x] Der Mensch sieht am Handy in „Mehr zum Chat“ alle Verknüpfungen, erkennt, welche der Agent gesetzt hat, öffnet sie mit einem Tipp und kann jede lösen.
  - Prüfung: standard · E2E bei 390 und 320 px
- [x] Verknüpfungen auf dem Rechner, etwa Pfade und Kennungen der Sessions, kommen nicht neu ins Repository.
  - Prüfung: critical · Unit-Test
- [x] Eine Verknüpfung durch den Agenten verschiebt kein Ticket in eine andere Spalte und startet keinen Autopiloten.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Annahmen: Der Agent darf seine eigene Session ohne Rückfrage verknüpfen, wie beim Umbenennen (127). „Arbeitsstand“ steht im Zitat neben „prs“; gemeint sein kann der Work Context aus dem Glossar oder ein nur lokaler Pull Request. Das Ticket deckt beides ab. „Repos“ meint Projekte, die in Minimap offen sind, keine beliebigen Adressen. Die Einteilung in Stufen ist ein Vorschlag.
- 27.12.2026, Projektleitung: Angenommen für Stufe 1 und 2, nach dem Rest von 236. Die Kernfunktion entsteht hier. #385 und #389 regeln nur, wie Verknüpfungen in Liste und Projekt aussehen, und bauen auf derselben Ablage auf. Vor dem Bau beide Entwürfe lesen und Abweichungen melden. Stufe 3 erst bei Bedarf.
- 27.12.2026, Umsetzung: **Stufe 1 fertig**, `Entwurf grün` auf `fa4facd675`. Angehakt ist, was von Stufe 2 unabhängig belegt ist (`chat-links.test.ts`, `link-places.test.ts`, `ChatLinks.test.ts`, E2E `verknuepfung-oeffnen-und-loesen` bei 390 und 320 px). Die übrigen Kriterien nennen auch Branch, Worktree oder Arbeitsstand; für Stufe 1 sind sie durch dieselben Tests gedeckt, angehakt werden sie mit Stufe 2. Die ist örtlich gebaut und geht nach einem grünen #384 auf den Pull Request. Das Ticket bleibt bis dahin im Bau.
- 27.12.2026, Umsetzung: **Ein wackelnder E2E-Fall war ein echter Fehler.** Startete Minimap gerade neu, während man „Mehr zum Chat“ öffnete, las das Handy die Angaben bei noch geschlossenem Projekt. Den Zustand „zu“ bekam es selbst nie mit, darum fehlte „Verknüpft mit“, bis man das Blatt neu öffnete. Jetzt nennt der Rechner in den Angaben, dass das Projekt zu ist, und das Handy sieht nach 2,5 Sekunden wieder nach, solange es das Projekt für offen hält oder das Lesen scheiterte. Belegt mit einem Test, der vorher rot war (`ChatSheet.test.ts`), und einem am Rechner (`about.test.ts`).
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 3, 4, 5, 6, 7, 8, 9, 11 belegt. Offen: 10: Test, dass die Akte eines Pull Requests im Repo die Session nicht enthält; der Code schreibt sie nur ins lokale Profil.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`actions.test.ts`): Eine verknüpfte Session steht in keiner Datei des Projekts, auch nicht, wenn die Akte danach neu geschrieben wird (10). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 10. Der Rest braucht das iPhone oder VoiceOver.
