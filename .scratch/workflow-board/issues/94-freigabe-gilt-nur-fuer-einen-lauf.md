---
stage: verify
---

# 94: Eine Freigabe in einem Workflow gilt nur für einen Lauf

**What to build:** Wartet ein Lauf auf die Entscheidung zu einer Frage, zählt eine Antwort nicht, die schon ein anderer Lauf genutzt hat. Minimap wartet dann auf eine neue Antwort, statt den freigegebenen Schritt noch einmal auszuführen.

**Type:** task

**Blocked by:** 91

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 317, 319, 322, 332

Heute gilt eine alte Entscheidung noch einmal, wenn ein Lauf dieselbe Kennung erneut ermittelt (`ownDecision` in `src/main/workflows/triggers/decision-wait.ts`): nach dem Abzweigen vor der Freigabe mit `failed` und `retry`, nach `restart` mit dem ermittelnden Schritt, und bei einem neuen `start` mit der alten Kennung als Startwert.

## Abnahmekriterien

- [x] Hat ein anderer Lauf derselben Umgebung die Entscheidung schon genutzt, wartet dieser Lauf auf eine neue Antwort und führt den Schritt dahinter nicht aus. Das gilt für jede Art des Aufrufers, auch für den Menschen.
  - Prüfung: critical · Test je Weg (abzweigen, `restart`, neuer `start`) und je Art des Aufrufers · manual
  - Beleg: test · tests/unit/main/app/workflow-release-once.test.ts: abzweigen, `restart` und neuer `start`, je Mensch, Minimap-Agent und Client durch das Tor · 38b7f127da
- [x] Derselbe Lauf behält seine Entscheidung, auch nach einem Neustart der App.
  - Prüfung: critical · Test mit Neustart nach der Antwort und vor dem Schritt dahinter · manual
  - Beleg: test · tests/unit/main/workflows/triggers/decision-once.test.ts: Neustart nach der Antwort und vor dem Schritt dahinter, während ein zweiter Lauf wartet · 38b7f127da
  - Beleg: test · tests/unit/main/workflows/triggers/decision-deadline.test.ts: genutzte Antwort bleibt nach der Frist gültig, auch nach einem Neustart (E332) · b011f990b3
  - Beleg: test · tests/unit/main/workflows/triggers/decision-deadline.test.ts: ebenso, wenn vor der Frist noch eigener Text oder eine neue Fassung kam, mit Absturz und ohne · 1f389f276
  - Beleg: test · tests/unit/main/workflows/triggers/decision-refused.test.ts: auch eine Ablehnung bleibt nach dem Neustart eine Ablehnung, mit und ohne `onError`, durch Mensch und Frist, auch im aufgerufenen Workflow · 94ddc40259
- [x] Der wartende Lauf hängt nicht fest: Eine neue oder korrigierte Antwort gibt ihn frei, und seine Anzeige sagt, worauf er wartet.
  - Prüfung: standard · Test am Monitor; Sichtprüfung in der laufenden App · manual
  - Beleg: test · tests/unit/main/app/workflow-release-again.test.ts: von der Route des Fensters bis zum freigegebenen Lauf, echtes Buch der Fragen; tests/unit/main/workflows/triggers/decision-once.test.ts am Monitor · 5f3bd28813
  - Beleg: screenshot · ![Der Lauf sagt, worauf er wartet](assets/94-lauf-wartet.png) · 5f3bd28813
  - Beleg: screenshot · ![Noch einmal freigeben an der beantworteten Frage](assets/94-noch-einmal-freigeben.png) · 5f3bd28813
  - Beleg: test · nach der Frist abgelehnt statt wartend, mit Grund (E332): tests/unit/main/workflows/triggers/decision-deadline.test.ts, tests/unit/main/app/workflow-release-again.test.ts, tests/unit/renderer/src/components/workflows/monitor/RunMonitor.test.ts · b011f990b3
- [x] Zwei Läufe, die gleichzeitig auf dieselbe Entscheidung warten, nutzen sie nicht beide.
  - Prüfung: critical · Test mit zwei wartenden Läufen und einer Antwort · manual
  - Beleg: test · tests/unit/main/workflows/triggers/decision-once.test.ts: zwei Läufe, zwei Monitore zugleich, eine Antwort; dazu die Ablage mit zwei Schreibern desselben Stands · 38b7f127da
  - Beleg: test · tests/unit/main/workflows/triggers/decision-deadline.test.ts: zwei wartende Läufe, eine Antwort vor der Frist, einer nutzt sie, der andere ist abgelehnt · b011f990b3
- [x] Ticket 91 und `docs/architecture.md` beschreiben die Regel so, wie sie gilt.
  - Prüfung: standard · Dokumente im Diff · manual
  - Beleg: commit · Kommentar in Ticket 91, `docs/architecture.md` (Workflow-Läufe steuern) und `docs/breaking-changes.md` · 38b7f127da
  - Beleg: commit · E332 in `docs/architecture.md` und `docs/breaking-changes.md` · b011f990b3

## Comments

- 2026-12-26: Aus der Nachprüfung von Paket 03 (`63410c5f1b`), dort in drei Fällen am Monitor nachgestellt. Der Nutzer hat entschieden, dass eine Freigabe nur für einen Lauf gilt (E322).
- 2026-12-26 (gebaut):
  - Der Prüfpunkt, der den Schritt freigibt, nennt die Antwort als `usedAnswer`. Die Ablage prüft das im selben Zug, in dem sie schreibt; der zweite Lauf bekommt `conflict`, fragt im nächsten Takt neu und wartet. Welche Antwort für ihn nicht zählt, steht in seiner Frage (`spent`), und daraus sagt der Laufmonitor, worauf er wartet (`PendingDecisions.vue`).
  - `repeats` und `ownDecision` sind entfernt. Hat noch kein Lauf die Antwort genutzt, darf es damit auch ein abgezweigter oder neu gestarteter; vorher wartete er immer neu.
  - Bei fester Kennung zählt weiter keine Antwort, die schon galt, als der Schritt zu warten begann, auch in einer Schleife desselben Laufs und beim Wiederholen des Schritts von Hand.
  - Ein aufgerufener Lauf und sein Aufrufer sind zwei Läufe: Warten beide auf dieselbe Entscheidung, braucht jeder seine eigene Antwort.
  - Alte Journale ohne `usedAnswer`: Eine Antwort, nach der der Schritt nicht belegt abgelehnt wurde, gilt als genutzt.
  - Läufe entfernt Minimap nie aus dem Journal; archivieren lassen sich nur Entwürfe. Wer das ändert, muss die genutzten Antworten aufheben (`docs/breaking-changes.md`).
  - **Grenzen:** Ermittelt ein Lauf seine Kennung selbst und kommt in einer Schleife ohne neue Antwort wieder an denselben Schritt, behält er seine Antwort, wie bisher. Stürzte die App vor dem Umbau zwischen Antwort und Schritt ab und kann ein anderer Lauf die Antwort genutzt haben, bleibt der Schritt ungeklärt, bis ihn jemand als fehlgeschlagen meldet und wiederholt.
- 2026-12-27 (Nachprüfung, behoben): Eine ablehnende Antwort galt als genutzt, wenn danach kein `reject` im Journal stand, etwa bei verweigerter Fortsetzung oder nach einem Stopp; jeder spätere Lauf brauchte dann eine Korrektur zu viel. Der Prüfpunkt `answer` trägt jetzt `refused`, wenn die Entscheidung den Schritt nicht freigab, und nutzt dann keine Antwort. Dieselbe Schwäche an zwei Nachbarstellen:
  - Ältere Journale: Auch eine Fortsetzung, die mit `blocked` nie begann oder nach `unknown` als gescheitert gemeldet wurde, lässt die Antwort offen. Eine alte Ablehnung, nach der der Lauf nur stoppte, bleibt unklar und gilt weiter als genutzt.
  - Abzweigen (E319, `human-approval.ts`): Hinter einer so vermerkten Ablehnung ist nicht mehr nur der Mensch zugelassen, denn erteilt wurde nichts.
  - Tests: `decision-once.test.ts` und `human-approval.test.ts`, alle fünf Fälle scheitern ohne die Behebung.
- 2026-12-27 (Nachprüfung zu `1005ac65e7`, behoben): In der App gab es keinen Weg zu der neuen Antwort, auf die ein zweiter Lauf wartet; die Tests gingen am Fenster vorbei.
  - **„Noch einmal freigeben“** steht jetzt an der beantworteten Frage, solange ein Lauf auf eine neue Antwort wartet. Die Frage steht dann wieder unter „Offen“, zählt mit und trägt das Wort „Lauf wartet“; der Laufmonitor verweist auf „Entscheidungen“. Der Klick schickt dieselbe Antwort als `correction` mit `supersedes`. Wartet beim Klick keiner mehr, ist das `conflict`.
  - Ob einer wartet, melden die Läufe über den Port `WorkflowDecisions` (`awaited`), bei jeder Änderung und in jedem Takt. Die Interaktionsseiten lesen keine Läufe und brauchen kein neues Glied von `core`.
  - Je Klick geht genau ein Lauf weiter. Warten mehrere, bietet die Frage es danach wieder an.
  - **Was die Session bekommt:** Sie bekommt die Korrektur einmal als eigenes Ereignis mit Bezug, die erste Antwort nicht noch einmal. Das verlangen `vertrag.md` (lückenlose Sequenzen, `correction` mit `supersedes`) und agent-driven-interactions/08; der Hinweis am Knopf sagt es.
  - **Wer es darf:** nur das Fenster, das die Frage zeigt. Der Eintrag nimmt nur Fenster an, die Agenten-API hat keine Operation dafür, und eine Seite im Rahmen kann höchstens eine Rückfrage vorschlagen. Der Fenster-Teil einer Erweiterung, der der Nutzer vertraut, läuft im Fenster selbst und gilt dort wie überall als Fenster.
  - **Ältere Journale:** Eine ungenannte Freigabe entwertet keine Antwort mehr, die danach gespeichert wurde. Die Zeit kommt aus dem Zustellauftrag (`answeredAt` des Interaktionsspeichers); gleiche oder unbekannte Zeit gilt weiter als nicht sicher neuer.
  - Tests: `workflow-release-again.test.ts` geht von der Route des Fensters bis zum freigegebenen Lauf mit dem echten Buch der Fragen, dazu je Aufrufer; `release-again.test.ts` (Rahmen und Gast), `InteractionReleaseAgain.test.ts` (Oberfläche), `decision-once.test.ts` (dreistufiger Aufruf, `wait.version`), `decision-journals.test.ts` (ältere Journale).
  - Sichtprüfung mit `npm run live` unter Linux (`xvfb-run`, eigenes Profil): Laufjournal und Frage kamen aus dem Testaufbau, ohne echte Session. Der Lauf wartete, der Klick gab ihn frei, und er stand danach an seinem nächsten Schritt; im Speicher lag genau eine Korrektur.
  - **Grenzen:** Der Weg wiederholt nur dieselbe Antwort; wer den zweiten Lauf ablehnen will, stoppt ihn. Eine beantwortete Frage, deren Antworten alle zugestellt sind, fällt 30 Tage nach der letzten Änderung aus dem Speicher; ein Lauf, der dann noch wartet, lässt sich nur stoppen. Nicht geprüft: E2E, macOS und Windows, zwei echte Prozesse.
- 2026-12-27, **Frage an den Nutzer:** Ist das Ablaufdatum einer beantworteten Frage vorbei, nimmt sie keine Antwort mehr an, auch keine Korrektur. „Noch einmal freigeben“ erscheint dann nicht, und ein zweiter Lauf wartet, bis ihn jemand stoppt. Soll es dabei bleiben? **Empfehlung:** ja, denn das Ablaufdatum sagt, bis wann eine Zustimmung gelten darf; der Schritt sollte dann aber wie bei einer unbeantworteten Frage abgelehnt werden, statt weiter zu warten. Gebaut ist nur der erste Teil.
  - **Antwort des Nutzers (27.12., E332):** wie empfohlen. Ist die Frist abgelaufen, gilt ein Schritt, der noch auf eine neue Antwort wartet, als abgelehnt; was ein Lauf vor der Frist genutzt hat, bleibt gültig. Gebaut, siehe den letzten Eintrag.
- 2026-12-27 (Nachprüfung zu `6cca7a47a9`, behoben): Endete ein wartender Lauf, während seine Umgebung zu war, blieb „Noch einmal freigeben“ an der Frage stehen, und ein Klick speicherte eine Korrektur, die ein späterer Lauf nutzen konnte.
  - Was gemeldet ist, merkt sich jetzt der Zusammenbau je Umgebung (`awaiting` in `src/main/workflow/runs/index.ts`), nicht mehr der einzelne Laufmonitor. Der Monitor, der den Lauf in der geschlossenen Umgebung stoppt, nimmt die Meldung sofort zurück. Wartete nie einer, startet die Erweiterung weiterhin nicht.
  - Nachbarstelle: Ist die Erweiterung aus, wenn der letzte wartende Lauf endet, gilt das nicht mehr als gemeldet; die nächste Meldung holt es nach. Die übrigen Merker je Monitor (Ansprüche, Tickets, Signale, Fastlane) speisen keinen Stand, der ihn überlebt.
  - `src/main/interaction-frame/awaited-answers.ts` verletzte seit `5f3bd28813` die Schichtgrenze zu `page`. Die Zustandsquelle kommt jetzt vom Zusammenbau; die Regel ist unverändert.
  - Tests: `workflow-release-again.test.ts` (schließen, stoppen, öffnen, dann `conflict`; und Schließen und Öffnen mit weiter wartendem Lauf), `awaited-answers.test.ts` (zweiter Monitor, abgeschaltete Erweiterung). Der Fall aus der Nachprüfung und der mit der abgeschalteten Erweiterung scheitern ohne die Behebung.
- 2026-12-27 (E332 gebaut):
  - Nach der Frist geht der wartende Schritt denselben Weg wie bei einer nie beantworteten Frage: Prüfpunkt `answer` mit `refused`, dann `reject`; er führt nichts aus und nutzt keine Antwort. Neu trägt der Prüfpunkt `expired`, in beiden Fällen, und der Laufmonitor, sein Verlauf und der Bericht sagen „Die Frist der Frage ist abgelaufen. Der Schritt gilt als abgelehnt.“ (de und en).
  - Eine Antwort oder Korrektur von vor der Frist gibt noch frei, auch wenn der Monitor sie erst danach liest: Nach der Frist nimmt die Frage nichts mehr an, was dort steht, kam also davor.
  - Er wartet weiter statt abzulehnen, solange die Frage oder das Laufjournal nicht zu lesen ist, und solange unbekannt ist, ob ein älteres Journal gerade diese Antwort nutzte (Zeit der Antwort unbekannt). Wird die Zeit bekannt und nutzte sie niemand, gibt die Antwort noch frei.
  - Nachbarstellen: Auch nach einer Korrektur mit eigenem Text oder bei einer anderen Fassung (`wait.version`) wartete der Schritt nach der Frist ohne Ende; er ist jetzt abgelehnt. Stürzte die App direkt nach der Ablehnung ab, endet der Schritt als gescheitert statt ungewiss.
  - „Noch einmal freigeben“ verschwindet mit der Frist; ein später Klick speichert nichts und sagt „Nicht gesendet · Abgelaufen“ (`expired`, vorher `conflict`, „Veraltet“). Die Erwartung im vorhandenen Test ist entsprechend geändert.
  - Tests: `decision-deadline.test.ts` (Ablauf im Warten, Neustart, Antwort kurz vor der Frist, genutzte Antwort nach Neustart, unlesbarer Speicher, zwei wartende Läufe), `workflow-release-again.test.ts` (vom Fenster aus, auch mit geschlossener Umgebung), `RunMonitor.test.ts` (Grund, de und en), `decision-release.test.ts`, `workflow-decisions.test.ts`.
  - **Grenzen:** Die Frist wirkt mit dem nächsten Takt der offenen Umgebung; ein pausierter Lauf bleibt pausiert und lehnt nach dem Fortsetzen ab. Fehlt die Frage im Speicher ganz, wartet der Schritt weiter wie bisher. Blockierende Fragen eines Autopilot-Ticketlaufs (`autopilot-decisions.ts`) sind nicht geändert: Wartet dort ein Lauf nach verbrauchter Antwort auf eine neue, lehnt die Frist ihn nicht ab; E332 spricht nur von Schritten eines Workflows.
  - Nicht geprüft: Sichtprüfung in der laufenden App, E2E, macOS und Windows, zwei echte Prozesse.
- 2026-12-27 (Nachprüfung zu `4c63fd847`, behoben): Eine Antwort, die der Lauf vor der Frist schon genutzt hatte, konnte nach der Frist trotzdem scheitern, wenn die App vor der Fortsetzung abstürzte und zur Frage noch eigener Text oder eine neue Fassung kam. Der Lauf endete als gescheitert, die Antwort blieb verbraucht.
  - Nennt das Journal die genutzte Antwort, nimmt die Frist sie dem Lauf nicht mehr (`keepsUsed` in `decision-wait.ts`): Der Abgleich endet als erledigt, mit derselben `usedAnswer`.
  - Nachbarstelle: Dasselbe galt ohne Absturz, wenn Text oder Fassung und die Frist zwischen die genutzte Antwort und ihre Fortsetzung fielen; der Schritt war dann abgelehnt.
  - Tests: `decision-deadline.test.ts`, je mit eigenem Text, neuer unbeantworteter Fassung und neuer beantworteter Fassung bei `wait.version`, mit Absturz und ohne; alle sechs scheitern ohne die Behebung. Eine Korrektur auf „Nicht freigeben“ lehnt weiter ab.
  - **Grenzen:** Vor der Frist gilt unverändert: Kommt nach dem Absturz eigener Text oder eine neue Fassung, bleibt der Schritt ungeklärt, bis die Frist abläuft oder eine neue Antwort kommt. Nennt ein älteres Journal die genutzte Antwort nicht, endet der ungeklärte Schritt in diesem Fall nach der Frist als gescheitert, denn dort ist nicht zu erkennen, ob er freigegeben oder abgelehnt war.
- 2026-12-27 (Nachprüfung, behoben): Endete die App zwischen „abgelehnt“ und der Fortsetzung, galt der Schritt nach dem Neustart als gescheitert. Mit `onError` liefen dort Schritte, und der Lauf endete als erledigt statt abgelehnt.
  - Steht die Ablehnung am erteilenden Prüfpunkt (`refused`), endet der ungeklärte Schritt mit dem nächsten Takt als abgelehnt, wie ohne Absturz: durch den Menschen, durch Schließen und durch die Frist, auch in einem aufgerufenen Workflow. Er fragt dafür nicht noch einmal; eine spätere Korrektur oder eine unlesbare Frage ändern daran nichts.
  - Nachbarstelle: Nahm der Mensch eine schon genutzte Freigabe vor dem Neustart zurück, ist der Schritt jetzt ebenso abgelehnt statt gescheitert.
  - Der Abgleich schreibt den vorhandenen Prüfpunkt `reject`. Das Format des Journals bleibt gleich; Laufmonitor, Bericht, `human-approval.ts` und `used-answers.ts` lesen ihn schon richtig. Alte Läufe behalten ihren Ausgang.
  - Von Hand „fehlgeschlagen“ melden geht weiter, wo keine Ablehnung steht. Wo eine steht, antwortet Minimap `denied`, außer der Lauf ist gestoppt oder abgebrochen: Dort räumt es nur auf und macht den Neustart frei.
  - Tests: `decision-refused.test.ts` (20 von 26 Fällen scheitern ohne die Behebung), `engine/events.test.ts`. Drei Erwartungen in `decision-deadline.test.ts` und `decision-wait.test.ts` heißen jetzt abgelehnt statt gescheitert.
  - **Grenzen:** Ein pausierter Lauf lehnt erst nach dem Fortsetzen ab. Nennt ein älteres Journal weder Ablehnung noch genutzte Antwort und ist die Frist um, endet der Schritt weiter als gescheitert. Ein Lauf, der direkt hinter der Ablehnung abzweigt, hat diesen Prüfpunkt nicht im eigenen Journal; sein Schritt bleibt wie bisher ungeklärt, bis ihn jemand meldet.
  - Nicht geprüft: laufende App, E2E, macOS und Windows, ein echter Absturz des Prozesses (im Test nachgestellt).
- 2026-12-27 (Hinweis): Seit workflow-board/96 (E334) gibt eine Antwort von vor der Frist nicht mehr frei, wenn sie bis dahin kein Lauf genutzt hat. Die Sätze oben, nach denen sie auch dann noch zählt, wenn der Monitor sie erst danach liest, gelten damit nicht mehr; was ein Lauf genutzt hat, bleibt gültig.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
