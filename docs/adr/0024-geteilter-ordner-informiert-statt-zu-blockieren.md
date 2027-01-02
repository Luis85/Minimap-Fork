# Geteilter Ordner informiert, statt einen manuellen Start zu blockieren

Status: angenommen ([sessions/63](../../.scratch/sessions/issues/63-geteilter-ordner-ohne-blockierende-rueckfrage.md))

Folgt auf IR-06 ([integrationsreview/06](../../.scratch/integrationsreview/issues/06-belegung.md)). Seitdem zählt jede Session als Schreiber, die in einem Ordner offen ist (`terminalOccupancy` in `src/shared/sessions/checkout-occupancy.ts`), auch wenn sie nur auf eine Eingabe wartet. Ein manueller Start in einem solchen Ordner öffnet vor dem Start einen modalen Dialog („Another task can change these files“, `confirmWriter` in `src/main/ipc/routes/confirm-writer.ts`). Die Zustimmung gilt nur für diesen einen Start. Im Hauptordner sind fast immer Sessions offen, darum erscheint der Dialog bei fast jedem neuen Chat. Er unterbricht einen gewollten, alltäglichen Schritt und bietet dabei als Ausweg nur „Abbrechen“ oder „Trotzdem“ an. Das widerspricht dem Grundsatz „ruhig statt aufdringlich“ aus `PRODUCT.md`.

## Entscheidung

Mehrere Sessions in einem Ordner sind beim manuellen Start ein Zustand, über den die App informiert. Ein Konflikt, den die App abwehren muss, sind sie nicht. Claude Code selbst erlaubt mehrere Sessions in einem Ordner. Wer startet, sieht den Zustand und entscheidet selbst.

- **Manueller Start ohne Rückfrage.** Ein Start mit einem Menschen davor (neue Session, Fortsetzen, direkter Agent, Chat-Agent ohne Zeitplan) meldet sich mit `attended: true` an (`CheckoutWriter` in `src/main/ports/native-folders.ts`). Er erhält die Reservierung auch dann, wenn der Ordner schon belegt ist. `confirm` am Schreiber, den modalen Dialog `writer-question` und seinen IPC-Kanal gibt es nicht mehr.
- **Auch ein vorhandener Worktree fragt nicht mehr.** Die Rückfrage „In <Worktree> läuft schon eine Session“ (worktree-management/05, Q12) entfällt aus demselben Grund. Am Ticket fragt das Board weiter, wenn am Ticket schon eine Session läuft: Diese Frage gilt der doppelten Arbeit am Ticket, nicht dem Ordner.
- **Die Information kommt vor der Wahl.** Die Ordnerwahl beim Start zeigt neben jedem Ordner die Zahl der dort laufenden Sessions als Wort an, und ein neuer Worktree liegt einen Klick daneben. Die Anzeige ersetzt die Rückfrage. Einen erklärenden Satz gibt es nicht.
- **Hart bleibt, was unklar oder unbeaufsichtigt ist:**
  - Die App weist einen Start ab, solange im Ordner eine Session startet, fortgesetzt wird oder stoppt (`'blocked'`). Das gilt auch, solange ein früherer Schreiber den Ordner noch hält (`previousWriter`). Der Zustand dauert kurz, und eine Zustimmung könnte sich auf etwas beziehen, das gleich anders aussieht.
  - Zwei Prozesse schreiben nie in dieselbe Session. Diese Regel bleibt unverändert.
  - Schreiber der Arten `automatic` und `workflow` (Ausnahme im [Nachtrag](#nachtrag-vom-29-dezember-2026-bewusst-gestartete-skripte)) (Autopilot, Workflow-Schritte, Hintergrundaufträge) erhalten einen belegten Ordner weiterhin nicht. Sie brauchen einen freien Ordner oder einen eigenen Worktree (ADR 0021, Git-Aktionen in Workflows). Bei ihnen schaut niemand zu, der die Lage einschätzen könnte.
  - Umgekehrt teilt ein manueller Start keinen Ordner, den ein unbeaufsichtigter Schreiber hält. Geteilt wird nur mit Schreibern, die selbst `attended` sind und gerade teilen können (`canShare`).
- **Die Buchführung bleibt.** Jeder Schreiber erhält weiter seinen eigenen Eintrag in `writers` und gibt ihn genau einmal frei. Die Belegung, die Workflows und das Aufräumen von Worktrees lesen, zählt manuelle Sessions also weiterhin.

## Nachtrag: hinterlassene Nachrichten (28.12.2026, [remote-control/330](../../.scratch/remote-control/issues/330-wartende-nachricht-bei-belegtem-ordner.md))

Schickt jemand während eines Laufs eine weitere Nachricht, geht sie erst nach dessen Ende ab. Bisher galt sie dann als unbeaufsichtigt und blieb liegen, sobald im selben Ordner ein anderer Chat arbeitete. „Jetzt senden“ schickte dieselbe Nachricht dagegen ohne Weiteres ab.

- **Eine Nachricht, die ein Mensch für genau diesen Chat schrieb, gilt als beaufsichtigt**, auch wenn sie später von selbst abgeht. Sie teilt den Ordner nach denselben Regeln wie „Jetzt senden“. Das gilt für die Warteschlange des Handys und für die des Fensters (`startNative`). Ihre Rechte und Freigaben ändern sich dadurch nicht.
- **Hält ein unbeaufsichtigter Schreiber den Ordner oder startet oder stoppt dort eine Session, wartet sie weiter** und geht ab, sobald er frei ist. Am Handy steht so lange „Wartet auf den Arbeitsordner“.
- **Weckungen bleiben, wie sie sind:** Ein Chat, den Minimap auf Wunsch seines Nutzers weckt, teilt den Ordner weiterhin. Autopilot, Workflows, Hintergrundaufträge und Aufträge von Agenten bleiben unbeaufsichtigt.

## Folgen

- Ein neuer Chat startet im Hauptordner ohne Unterbrechung. Das Risiko, dass sich zwei Sessions gegenseitig Änderungen überschreiben, trägt der Mensch, der den Ordner gewählt hat. Die Ordnerwahl hat es ihm vorher gezeigt.
- Das Abnahmekriterium von IR-06 „meldet vor der zweiten Wirkung den Konflikt“ erfüllt beim manuellen Start die Anzeige in der Ordnerwahl, keine Rückfrage mehr. Unbeaufsichtigte Starts werden wie bisher zurückgestellt.
- `coveredByConsent` und die Zustimmung je Start entfallen. `terminalOccupancy` meldet nur noch frei, `blocked` oder `shared`.
- Ausgeschlossen ist eine dauerhafte Einstellung „nie wieder fragen“. Eine Rückfrage, die man abschalten muss, ist die falsche Voreinstellung.

## Abgrenzung zur Git-Leiste

Die Regel zum Start einer Session gilt unabhängig von der einmaligen Zustimmung vor einem manuellen Git-Eingriff (Git-Integration I4). Die Git-Leiste prüft die konkreten Schreiber erneut unmittelbar vor der Wirkung. Ein Wechsel der Session-Identität entwertet die Zustimmung auch bei unveränderter Anzahl. Die Rückfrage erfolgt über den Systemdialog für Git. Eine neue Session benötigt dafür keinen eigenen Dialog.

## Nachtrag vom 29. Dezember 2026: bewusst gestartete Skripte

Vom Nutzer angenommen (checks/09). Eine offene Session belegt ihren Ordner. Startete ein Agent aus seiner Session einen Workflow in diesem Ordner, etwa einen Check vor dem Push, wartete der Lauf auf genau diese Session.

- **Skripte und Befehle eines bewusst gestarteten Laufs teilen den Ordner** mit offenen Sessions und anderen bewusst gestarteten Schreibern (`sharesCheckout` in `src/shared/workflows/checkout.ts`). Bewusst gestartet ist jeder Lauf ohne `unattended`, ob ein Mensch oder ein Agent ihn begann; aufgerufene Workflows erben die Angabe.
- **Umgekehrt** darf ein Mensch eine Session starten, während so ein Skript läuft.
- **Unverändert** warten Läufe aus Auslösern. Ebenso warten in jedem Lauf Schritte, die Dateien oder Tickets schreiben, Git-Schritte und neue Sessions. Solange im Ordner eine Session startet, fortgesetzt wird oder stoppt, wartet jeder.

Das Risiko: Ein Skript, das Dateien ändert, kann einer Session dazwischenkommen. Es trägt, wer den Lauf startet. Ein eigener Worktree je Lauf wäre sicherer, prüfte aber ungesicherte Änderungen nicht mit und bräuchte jedes Mal die Abhängigkeiten.
