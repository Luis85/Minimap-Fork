# 94: Eine Freigabe in einem Workflow gilt nur für einen Lauf

**What to build:** Wartet ein Lauf auf die Entscheidung zu einer Frage, zählt eine Antwort nicht, die schon ein anderer Lauf genutzt hat. Minimap wartet dann auf eine neue Antwort, statt den freigegebenen Schritt noch einmal auszuführen.

**Type:** task

**Blocked by:** 91

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 317, 319, 322

Heute gilt eine alte Entscheidung noch einmal, wenn ein Lauf dieselbe Kennung erneut ermittelt (`ownDecision` in `src/main/workflows/triggers/decision-wait.ts`): nach dem Abzweigen vor der Freigabe mit `failed` und `retry`, nach `restart` mit dem ermittelnden Schritt, und bei einem neuen `start` mit der alten Kennung als Startwert.

## Abnahmekriterien

- [x] Hat ein anderer Lauf derselben Umgebung die Entscheidung schon genutzt, wartet dieser Lauf auf eine neue Antwort und führt den Schritt dahinter nicht aus. Das gilt für jede Art des Aufrufers, auch für den Menschen.
  - Prüfung: critical · Test je Weg (abzweigen, `restart`, neuer `start`) und je Art des Aufrufers · manual
  - Beleg: test · tests/unit/main/app/workflow-release-once.test.ts: abzweigen, `restart` und neuer `start`, je Mensch, Minimap-Agent und Client durch das Tor · 38b7f127da
- [x] Derselbe Lauf behält seine Entscheidung, auch nach einem Neustart der App.
  - Prüfung: critical · Test mit Neustart nach der Antwort und vor dem Schritt dahinter · manual
  - Beleg: test · tests/unit/main/workflows/triggers/decision-once.test.ts: Neustart nach der Antwort und vor dem Schritt dahinter, während ein zweiter Lauf wartet · 38b7f127da
- [ ] Der wartende Lauf hängt nicht fest: Eine neue oder korrigierte Antwort gibt ihn frei, und seine Anzeige sagt, worauf er wartet.
  - Prüfung: standard · Test am Monitor; Sichtprüfung in der laufenden App · manual
- [x] Zwei Läufe, die gleichzeitig auf dieselbe Entscheidung warten, nutzen sie nicht beide.
  - Prüfung: critical · Test mit zwei wartenden Läufen und einer Antwort · manual
  - Beleg: test · tests/unit/main/workflows/triggers/decision-once.test.ts: zwei Läufe, zwei Monitore zugleich, eine Antwort; dazu die Ablage mit zwei Schreibern desselben Stands · 38b7f127da
- [x] Ticket 91 und `docs/architecture.md` beschreiben die Regel so, wie sie gilt.
  - Prüfung: standard · Dokumente im Diff · manual
  - Beleg: commit · Kommentar in Ticket 91, `docs/architecture.md` (Workflow-Läufe steuern) und `docs/breaking-changes.md` · 38b7f127da

## Comments

- 2026-12-26: Aus der Nachprüfung von Paket 03 (`63410c5f1b`), dort in drei Fällen am Monitor nachgestellt. Der Nutzer hat entschieden, dass eine Freigabe nur für einen Lauf gilt (E322).
- 2026-12-26 (gebaut):
  - Der Prüfpunkt, der den Schritt freigibt, nennt die Antwort als `usedAnswer`. Die Ablage prüft das im selben Zug, in dem sie schreibt; der zweite Lauf bekommt `conflict`, fragt im nächsten Takt neu und wartet. Welche Antwort für ihn nicht zählt, steht in seiner Frage (`spent`), und daraus sagt der Laufmonitor, worauf er wartet (`PendingDecisions.vue`).
  - `repeats` und `ownDecision` sind entfernt. Hat noch kein Lauf die Antwort genutzt, darf es damit auch ein abgezweigter oder neu gestarteter; vorher wartete er immer neu.
  - Bei fester Kennung zählt weiter keine Antwort, die schon galt, als der Schritt zu warten begann, auch in einer Schleife desselben Laufs und beim Wiederholen des Schritts von Hand.
  - Ein aufgerufener Lauf und sein Aufrufer sind zwei Läufe: Warten beide auf dieselbe Entscheidung, braucht jeder seine eigene Antwort.
  - Alte Journale ohne `usedAnswer`: Eine Antwort, nach der der Schritt nicht belegt abgelehnt wurde, gilt als genutzt.
  - Läufe entfernt Minimap nie aus dem Journal; archivieren lassen sich nur Entwürfe. Wer das ändert, muss die genutzten Antworten aufheben (`docs/breaking-changes.md`).
  - **Grenzen:** Ermittelt ein Lauf seine Kennung selbst und kommt in einer Schleife ohne neue Antwort wieder an denselben Schritt, behält er seine Antwort, wie bisher. Wartet ein Lauf auf eine noch unbeantwortete Entscheidung, zu der ein altes Journal eine ungenannte Antwort kennt, braucht er einmal eine Korrektur mehr. Stürzte die App vor dem Umbau zwischen Antwort und Schritt ab und kann ein anderer Lauf die Antwort genutzt haben, bleibt der Schritt ungeklärt, bis ihn jemand als fehlgeschlagen meldet und wiederholt.
- 2026-12-26, offen: Das dritte Kriterium ist gebaut und am Monitor und am Bauteil getestet (`decision-once.test.ts`, `workflow-release-once.test.ts`, `WorkflowDecision.test.ts`). Die Sichtprüfung in der laufenden App fehlt noch, darum ohne Haken. Nicht geprüft: E2E, macOS und Windows.
- 2026-12-27 (Nachprüfung, behoben): Eine ablehnende Antwort galt als genutzt, wenn danach kein `reject` im Journal stand, etwa bei verweigerter Fortsetzung oder nach einem Stopp; jeder spätere Lauf brauchte dann eine Korrektur zu viel. Der Prüfpunkt `answer` trägt jetzt `refused`, wenn die Entscheidung den Schritt nicht freigab, und nutzt dann keine Antwort. Dieselbe Schwäche an zwei Nachbarstellen:
  - Ältere Journale: Auch eine Fortsetzung, die mit `blocked` nie begann oder nach `unknown` als gescheitert gemeldet wurde, lässt die Antwort offen. Eine alte Ablehnung, nach der der Lauf nur stoppte, bleibt unklar und gilt weiter als genutzt.
  - Abzweigen (E319, `human-approval.ts`): Hinter einer so vermerkten Ablehnung ist nicht mehr nur der Mensch zugelassen, denn erteilt wurde nichts.
  - Tests: `decision-once.test.ts` und `human-approval.test.ts`, alle fünf Fälle scheitern ohne die Behebung.
