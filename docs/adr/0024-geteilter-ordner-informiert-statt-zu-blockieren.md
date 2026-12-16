# Geteilter Ordner informiert, statt einen manuellen Start zu blockieren

Status: vorgeschlagen ([sessions/63](../../.scratch/sessions/issues/63-geteilter-ordner-ohne-blockierende-rueckfrage.md))

Folgt auf IR-06 ([integrationsreview/06](../../.scratch/integrationsreview/issues/06-belegung.md)). Seitdem zählt jede Session als Schreiber, die in einem Ordner offen ist (`terminalOccupancy` in `src/shared/sessions/checkout-occupancy.ts`), auch wenn sie nur auf eine Eingabe wartet. Ein manueller Start in einem solchen Ordner öffnet vor dem Start einen modalen Dialog („Another task can change these files“, `confirmWriter` in `src/main/ipc/routes/confirm-writer.ts`). Die Zustimmung gilt nur für diesen einen Start. Im Hauptordner sind fast immer Sessions offen, darum erscheint der Dialog bei fast jedem neuen Chat. Er unterbricht einen gewollten, alltäglichen Schritt und bietet dabei als Ausweg nur „Abbrechen“ oder „Trotzdem“ an. Das widerspricht dem Grundsatz „ruhig statt aufdringlich“ aus `PRODUCT.md`.

## Entscheidung

Mehrere Sessions in einem Ordner sind beim manuellen Start ein Zustand, über den die App informiert. Ein Konflikt, den die App abwehren muss, sind sie nicht. Claude Code selbst erlaubt mehrere Sessions in einem Ordner. Wer startet, sieht den Zustand und entscheidet selbst.

- **Manueller Start ohne Rückfrage.** Schreiber der Arten `terminal`, `direct` und `chat` mit einem Menschen am Start (neue Session, Fortsetzen, direkter Agent, Chat-Agent) erhalten die Reservierung auch dann, wenn der Ordner schon belegt ist. `claimWriter` ruft dafür kein `confirm` mehr auf. Den modalen Dialog `writer-question` gibt es nicht mehr.
- **Die Information kommt vor der Wahl.** Die Ordnerwahl beim Start zeigt neben jedem Ordner die Zahl der dort laufenden Sessions als Wort an, und ein neuer Worktree liegt einen Klick daneben. Die Anzeige ersetzt die Rückfrage. Einen erklärenden Satz gibt es nicht.
- **Hart bleibt, was unklar oder unbeaufsichtigt ist:**
  - Die App weist einen Start ab, solange im Ordner eine Session startet, fortgesetzt wird oder stoppt (`'blocked'`). Das gilt auch, solange ein früherer Schreiber den Ordner noch hält (`previousWriter`). Der Zustand dauert kurz, und eine Zustimmung könnte sich auf etwas beziehen, das gleich anders aussieht.
  - Zwei Prozesse schreiben nie in dieselbe Session. Diese Regel bleibt unverändert.
  - Schreiber der Arten `automatic` und `workflow` (Autopilot, Workflow-Schritte, Hintergrundaufträge) erhalten einen belegten Ordner weiterhin nicht. Sie brauchen einen freien Ordner oder einen eigenen Worktree (ADR 0021, Git-Aktionen in Workflows). Bei ihnen schaut niemand zu, der die Lage einschätzen könnte.
- **Die Buchführung bleibt.** Jeder Schreiber erhält weiter seinen eigenen Eintrag in `writers` und gibt ihn genau einmal frei. Die Belegung, die Workflows und das Aufräumen von Worktrees lesen, zählt manuelle Sessions also weiterhin.

## Folgen

- Ein neuer Chat startet im Hauptordner ohne Unterbrechung. Das Risiko, dass sich zwei Sessions gegenseitig Änderungen überschreiben, trägt der Mensch, der den Ordner gewählt hat. Die Ordnerwahl hat es ihm vorher gezeigt.
- Das Abnahmekriterium von IR-06 „meldet vor der zweiten Wirkung den Konflikt“ erfüllt beim manuellen Start die Anzeige in der Ordnerwahl, keine Rückfrage mehr. Unbeaufsichtigte Starts werden wie bisher zurückgestellt.
- `coveredByConsent` und die Zustimmung je Start entfallen für manuelle Schreiber. `confirm` im Port `CheckoutWriter` bleibt nur, wenn ein anderer Aufrufer ihn noch braucht, sonst entfällt er.
- Ausgeschlossen ist eine dauerhafte Einstellung „nie wieder fragen“. Eine Rückfrage, die man abschalten muss, ist die falsche Voreinstellung.
