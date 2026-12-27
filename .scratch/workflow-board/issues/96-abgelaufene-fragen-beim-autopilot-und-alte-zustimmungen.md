---
stage: verify
---

# 96: Nach der Frist wartet kein Autopilot-Lauf mehr, und eine ungenutzte Zustimmung gilt nicht weiter

**What to build:** Nach Ablauf der Frist einer Frage lehnt auch ein Autopilot-Lauf an einem Ticket ab, statt endlos zu warten. Eine Zustimmung, die bis zur Frist kein Lauf nutzte, gibt danach nichts mehr frei.

**Type:** task

**Blocked by:** 94

**Status:** ready-for-agent

Beide Fälle fand die Prüfung von 94. Der Nutzer hat sie am 27. Dezember 2026 entschieden (E333, E334 im Plan `.scratch/architecture/specs/zielarchitektur.md`). Heute bleibt ein späterer Ticketlauf auf `waiting`, wenn ein früherer die Antwort schon verbraucht hat (`src/main/agent-inbox/autopilot-decisions.ts:117-121`), und „Noch einmal freigeben“ hilft dort nicht, weil nur Workflow-Läufe melden, worauf sie warten (`src/main/workflows/triggers/awaited-answers.ts`).

## Abnahmekriterien

- [x] Wartet ein Autopilot-Lauf nach der Frist noch auf eine Antwort, gilt die Frage als abgelehnt, mit der Frist als Grund, auch wenn ein früherer Lauf die Antwort verbraucht hat und auch nach einem Neustart.
  - Prüfung: review · Test mit zwei Läufen, Frist und Neustart · manual
  - Beleg: test · tests/unit/main/agent-inbox/autopilot-decisions.deadline.test.ts: zwei Läufe an einer Frage, einer nutzte die Antwort, mit und ohne Neustart, dazu zwei Fenster · a10341f40
  - Beleg: test · tests/unit/main/app/autopilot-release-again.test.ts: Frist am echten Buch der Fragen, der Lauf endet mit `expired` · a10341f40
- [x] Vor der Frist lässt sich ein solcher Lauf am Fenster „Noch einmal freigeben“, wie ein Workflow-Schritt.
  - Prüfung: review · Test von der Route des Fensters bis zum fortgesetzten Lauf · manual
  - Beleg: test · tests/unit/main/app/autopilot-release-again.test.ts: von der Route des Fensters bis zum fortgesetzten Lauf, auch nach einem Neustart · a10341f40
- [x] Eine vor der Frist gegebene Zustimmung, die kein Lauf bis dahin genutzt hat, gibt nach der Frist nichts frei, weder einen Workflow-Schritt noch einen Autopilot-Lauf. Eine genutzte gilt für ihren Lauf weiter.
  - Prüfung: review · Test mit neuem Lauf nach der Frist und mit genutzter Antwort nach Neustart · manual
  - Beleg: test · tests/unit/main/agent-inbox/autopilot-decisions.deadline.test.ts: neuer Lauf nach der Frist, ungenutzte Antwort eines wartenden Laufs, genutzte Antwort nach Neustart · a10341f40
  - Beleg: test · tests/unit/main/workflows/triggers/decision-deadline.test.ts: dasselbe für den Workflow-Schritt, mit zwei Läufen, zwei Fenstern und Absturz nach der genutzten Antwort · a10341f40
  - Beleg: test · tests/unit/main/workflows/triggers/decision-same-run.test.ts: genutzte Antwort an weiteren Schritten desselben Laufs, parallel, in der Schleife und nach Neustart · e0a38d47b
- [x] Ist der Speicher der Fragen unlesbar, wird weder freigegeben noch abgelehnt.
  - Prüfung: standard · Test · manual
  - Beleg: test · tests/unit/main/agent-inbox/autopilot-decisions.deadline.test.ts: angehalten, mit und ohne genutzte Freigabe · a10341f40
  - Beleg: test · tests/unit/main/workflows/triggers/decision-deadline.test.ts: der Workflow-Schritt wartet, solange die Frage nicht zu lesen ist · a10341f40

## Comments

27.12.2026 · Angelegt nach der Entscheidung des Nutzers.
- 27.12.2026 (gebaut):
  - **Eine Regel für beide:** Nach der Frist gilt eine Freigabe nur noch für den Lauf, der sie genutzt hat (`isLapsed` in `src/shared/interactions/decision-release.ts`). Genutzt heißt: beim Workflow steht sie als `usedAnswer` im Laufjournal, beim Autopilot als `released` im Speicher der Läufe. Jeder andere ist abgelehnt, mit `expired` als Grund.
  - **„Noch einmal freigeben“:** Der Takt des Autopiloten meldet wartende Läufe über denselben Weg wie die Workflows (`awaited`). Beide Meldungen stehen getrennt, keine löscht die andere. Der Weg bleibt allein beim Fenster, das die Frage zeigt. Auch eigener Text lässt sich so wiederholen, denn er gibt einen Ticketlauf frei. Der Hinweis am Knopf sagt jetzt „Ein Lauf wartet“ statt „Ein Workflow-Lauf wartet“.
  - **Neustart:** Ging nach der Nutzung sicher nichts hinaus, bleibt `released` jetzt stehen, und der Lauf geht auch nach der Frist damit weiter. Endete die App mitten im Fortsetzen, bleibt er wie bisher `uncertain`, denn niemand weiß, ob die Session die Antwort bekam.
  - **Uhr geht zurück:** Eine Ablehnung bleibt, und eine einmal verfallene Antwort gilt bis zum Neustart der App nicht wieder.
  - **Geänderte Erwartungen aus 94:** Dort gab eine Antwort von vor der Frist auch dann noch frei, wenn der Lauf sie erst danach las. Das widerspricht E334. Vier Tests in `decision-deadline.test.ts` und einer in `decision-wait.test.ts` erwarten jetzt die Ablehnung, einer in `autopilot-decisions.test.ts` das bleibende `released`. Die Ausnahme für ältere Journale mit unbekannter Antwortzeit entfällt damit; nur ein ungeklärter Schritt, der die Freigabe schon nutzte, ohne sie zu nennen, behält sie.
  - **Inbox (Codex 2):** geändert sind dort nur `src/main/agent-inbox/autopilot-decisions.ts` und Kommentare in `src/main/ports/autopilot-decisions.ts`, dazu ihre Tests. Am Tor und an Sessions hat dieses Ticket nichts geändert.
- 27.12.2026, **Frage an den Nutzer:** Antwortet der Mensch in den letzten Sekunden vor der Frist, kann der nächste Takt (Workflow 5 s, Autopilot 1,5 s) zu spät kommen; dann ist der Lauf trotz Zustimmung abgelehnt. Länger wird die Lücke, wenn die Umgebung zu ist, die Session noch arbeitet oder im Terminal ein Entwurf steht. Soll das so bleiben? **Empfehlung:** ja, denn E334 sagt es so und im Zweifel läuft nichts ohne Zustimmung. Stört es, könnte ein schon wartender Lauf die Antwort gleich beim Senden nutzen; das wäre ein eigenes Ticket. Gebaut ist die wörtliche Regel.
- 27.12.2026 (Grenzen):
  - Warten zwei Ticketläufe schon vor der Antwort auf dieselbe Frage, gibt eine Antwort vor der Frist wie bisher beide frei. E322 (eine Freigabe, ein Lauf) spricht nur von Workflows, und Fragen ohne Frist sollten sich nicht ändern. Nutzte sie einer vor der Frist, ist der andere danach abgelehnt.
  - Holt der Agent die Antwort selbst mit `wait_for_response`, bekommt er sie auch nach der Frist; der Lauf endet dann als `delivered`.
  - Die Frist wirkt mit dem nächsten Takt der offenen Umgebung. Arbeitet die Session noch, erst wenn ihr Zug endet.
  - Der Grund steht im Speicher der Läufe; das Fenster zeigt ihn beim Autopilot nicht eigens an, wie schon bei einer nie beantworteten Frage.
- 27.12.2026 (nicht geprüft): E2E, Build, die laufende App, macOS und Windows, zwei echte Prozesse, ein echter Absturz und eine echte Hintergrund-Session.
- 27.12.2026 (nach unabhängiger Prüfung behoben, P2): Fragte ein Lauf mit zwei Schritten, in parallelen Zweigen oder in einer Schleife dieselbe Entscheidung ab, lehnte er nach der Frist den späteren Schritt ab, obwohl er die Antwort schon vor ihr genutzt hatte. Jetzt gilt sie für ihn weiter (`usedBefore` in `decision-wait.ts`, `usedHere` in `used-answers.ts`), auch nach einem Neustart. Tests: `tests/unit/main/workflows/triggers/decision-same-run.test.ts`.
  - **Nachbarstellen:** Die Fortsetzung (`resumed`) brauchte keine Änderung, denn jeder freigegebene Schritt nennt seine genutzte Antwort am eigenen Prüfpunkt. Ein Autopilot-Lauf wartet nur auf eine Frage, und `released` steht am Lauf selbst.
  - **Grenzen:** Für den späteren Schritt zählt nur die jüngste Antwort der Frage. Kam nach der genutzten noch eine Korrektur, eigener Text oder eine neue Fassung, ist er nach der Frist abgelehnt; auch vor der Frist hätte ihn die genutzte Antwort dann nicht mehr freigegeben. Nennt seine Frage die Antwort als verbraucht (feste ID), zählt sie für ihn ebenfalls nicht. Ein Journal von vor 94, das die genutzte Antwort nicht nennt, gibt den späteren Schritt nur frei, wenn der frühere belegt weiterlief, nachdem die Antwort gespeichert war.
