# 63: Neue Session im geteilten Ordner ohne blockierende Rückfrage

**What to build:** Ein manueller Start in einem Ordner mit laufenden Sessions startet sofort. Die Ordnerwahl zeigt die Belegung vorher als Wort an, und der modale Dialog „Another task can change these files“ entfällt.

**Type:** task

**Status:** needs-triage

Entscheidung in [ADR 0024](../../../docs/adr/0024-geteilter-ordner-informiert-statt-zu-blockieren.md) (Status: vorgeschlagen). Folgt auf [integrationsreview/06](../../integrationsreview/issues/06-belegung.md).

## Ausgangslage

Wer einen neuen Chat startet, bekommt fast immer diesen Dialog. Er listet jede offene Session im Ordner als Schreiber auf, auch solche, die nur auf eine Eingabe warten. Die Zustimmung „Start in parallel once“ gilt nur für diesen einen Start.

![Dialog beim Start einer neuen Session](assets/63-geteilter-ordner-ohne-blockierende-rueckfrage-1.png)

Stellen im Code:

- `reserve()` in `src/main/git/native-folders.ts`: Bei belegtem Ordner fragt die Funktion `owner.confirm` und prüft danach `coveredByConsent`.
- `confirmWriter` und `manualReservation` in `src/main/ipc/routes/confirm-writer.ts`; dazu `src/main/ipc/routes/start-direct.ts`, `src/main/sessions/new-session.ts` und `src/main/sessions/resume.ts`.
- `followWriterQuestions` in `src/renderer/src/stores/writer-questions.ts` (Dialog `writer-question`) mit den Texten `nativeChat.writer` in `src/shared/i18n/{de,en}/native-chat.ts`.
- `terminalOccupancy` und `coveredByConsent` in `src/shared/sessions/checkout-occupancy.ts`.
- Die Ordnerwahl zeigt die Belegung bisher nur als „· busy“ an (`NewAgentOptions.vue`).

## Abnahmekriterien

- [ ] Ein manueller Start (neue Terminal-Session, Fortsetzen, direkter Agent, Chat-Agent) in einem Ordner mit offenen Sessions startet ohne Dialog.
- [ ] Ist ein Ordner belegt, zeigt die Ordnerwahl beim Start die Zahl der dort laufenden Sessions als Wort an (z. B. „3 aktiv“). „Neuer Worktree“ bleibt in derselben Auswahl einen Klick entfernt. Erklärende Sätze und Tooltips kommen nicht dazu.
- [ ] Startet, stoppt oder wird im Ordner gerade eine Session fortgesetzt (`'blocked'`), oder hält ein früherer Schreiber ihn noch, weist die App den manuellen Start weiterhin ab. Die Abweisung erscheint als Zustand, nicht als modaler Dialog.
- [ ] `automatic`- und `workflow`-Schreiber erhalten einen belegten Ordner weiterhin nicht. Die bestehenden Tests dazu bleiben grün.
- [ ] Zwei Prozesse schreiben nie in dieselbe Session. Die bestehenden Tests dazu bleiben unverändert grün.
- [ ] Jeder manuelle Schreiber wird weiter in `writers` geführt und genau einmal freigegeben. Belegungsanzeige, Workflows und Aufräumen von Worktrees zählen ihn mit.
- [ ] Dialog `writer-question`, `followWriterQuestions`, `confirmWriter`, der IPC-Kanal `writerQuestion` und die Texte, die nicht mehr gebraucht werden, sind entfernt. `confirm` und `coveredByConsent` sind entfernt, sofern kein anderer Aufrufer sie braucht. `npm run check` und `npm run quality:change` finden keine toten Reste.
- [ ] Unit-Tests für `reserve()`: belegt plus manuell ergibt eine Reservierung ohne Rückfrage, `'blocked'` ergibt `busy`, belegt plus `automatic` ergibt `busy`.
- [ ] Die E2E-Journeys zur Belegung, die den Dialog erwarten, sind angepasst (`node tests/e2e/run.mjs --affected`).
- [ ] Live geprüft (`npm run live`): Mit drei offenen Sessions im Hauptordner startet eine neue Session sofort, und die Ordnerwahl zeigt „3 aktiv“.
- [ ] ADR 0024 steht nach der Umsetzung auf „angenommen“.

## Comments
