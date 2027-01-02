# 113: E2E „nimmt die Schnellabnahme zurück“ wackelt unter Windows

**What to build:** Der Test wartet nach „Rückgängig“ auf den Zustand, in dem die App die Schnellabnahme wieder anbietet, statt sofort zu klicken.

**Type:** task

**Status:** needs-triage

## Befund

CI-Lauf 52306900774 im Fork, Commit `ed6621c2ad`, „Windows / Electron (2/3)“: `jobs/08-parallel-in-worktrees-arbeiten/abnahme-im-worktree.e2e.mjs`, Fall „führt über zwei Features, nimmt die Schnellabnahme zurück und wartet bei Schreibfehlern“. Im zweiten `quick()`, gleich nach „Rückgängig“, bleibt der Titel „#02 Geführt“ statt „Fremd“. Einzeln wiederholt war der Fall grün.

Aus dem Code, nicht nachgestellt: `ReviewActions.vue` schließt nur dann ohne Dialog ab, wenn `quickRequest()` beim Klick und nach dem Sichern der Notizen denselben Stand liefert. Lädt die App den Stand der Änderungen nach „Rückgängig“ noch neu, öffnet sie stattdessen den normalen Dialog. Das ist vorsichtig und verliert nichts. Der Test prüft vor dem Klick nur Texte, die auch vom alten Stand stammen können.

## Abnahmekriterien

- [x] Die Ursache ist nachgestellt, etwa mit einer verzögerten Antwort auf den Stand der Änderungen, oder widerlegt und ersetzt.
  - Beleg: test · tests/unit/renderer/src/components/workflow/ReviewActions.reload.test.ts: 7 Fälle, ohne Behebung alle rot, mit ihr alle grün · 0b79a8377d
  - Beleg: manuell · App-Test unter Linux mit zufällig verzögerten IPC-Nachrichten (bis 60 ms), je Lauf 25-mal Abnehmen und Rückgängig: ohne Behebung 2 von 4 Läufen rot mit derselben Meldung wie in der CI, mit ihr 4 von 4 grün · 0b79a8377d
- [x] Der Test wartet auf einen sichtbaren Zustand, keine feste Zeit, und verlängert keine Frist.
  - Beleg: befehl · node tests/e2e/run.mjs --files=08 unter Linux: 16 bestanden; der App-Test wartet unverändert auf aria-busy · 0b79a8377d
- [ ] Zeigt die Nachstellung, dass ein Klick ganz ohne Wirkung bleibt, wird das in der App behoben, nicht im Test.

## Comments

- 2026-12-28, zum zweiten Mal rot (Lauf 52324483502, `b5de35f3aa`, einzeln grün). Ursache am Code belegt: „0 Dateien“ und „nachgewiesen“ stehen schon da, während die Entscheidungen zu zusätzlichen Dateien (`extras.ready`) und der Stand der unabhängigen Prüfung noch laden. So lange liefert `quickRequest` nichts, und die App öffnet den Dialog. Verloren geht nichts. Die Leiste der Entscheidung trägt jetzt `aria-busy`, bis beides da ist, und der Test wartet darauf. Der Ladezustand hat je einen Komponententest. Nicht nachgestellt: der App-Test selbst unter Last; das zeigt die CI unter Windows.
- 2026-12-29, zum dritten Mal rot (nur Windows, Lauf 52523956476), Ursache jetzt im laufenden Programm gesehen, behoben in `0b79a8377d`:
  - **Ursache:** Nach „Rückgängig“ meldet der Wächter des Boards das Ticket noch einmal, als neues Objekt mit derselben Fassung. `useExtraChanges` baute daraus einen neuen, inhaltsgleichen Bereich und lud die Entscheidungen erneut. `aria-busy` ging so auf „false“, 15 bis 40 ms später wieder auf „true“ und dann auf „false“. Ein Klick in der zweiten Ladezeit fand keine Auswahl und öffnete den Dialog „Ticket abnehmen?“; begann das Laden erst nach dem Klick, hieß er „Trotzdem abnehmen?“. Unter Windows kommt die Meldung vermutlich später an als unter Linux. Das Warten auf `aria-busy` im Test konnte die Lücke nicht schließen.
  - **Behebung in der App:** Ein inhaltsgleicher Stand lädt nicht neu. Ein Klick auf „Abnehmen“, während neu geladen wird, wartet auf den Stand und nimmt ab, wenn es derselbe ist; sonst fragt der Dialog.
  - **Dabei gefunden und behoben:** Meldet Git den Worktree neu, verschwand in der geführten Prüfung kurz die ganze Leiste. Ein Klick verfiel dabei ohne jede Wirkung, und ein offener Dialog „Zurückgeben“ verlor seinen Text. Belegt mit Komponententests, im App-Test trat es nicht auf.
  - **Offen, nicht behoben:** Kommt die Meldung „abgenommen“ des Boards erst nach „Rückgängig“ an, hält die Serie das Ticket für fremd erledigt, springt weiter und führt es nicht mehr. Das zeigte sich nur mit künstlich verzögerten Nachrichten und ohne Pause vor „Rückgängig“ (auch ohne die Behebung); in der CI war es nie der Fehler. Ob die Reihenfolge ohne Eingriff vorkommt, ist offen.
  - **Ungeprüft:** Windows und die CI. Der Dialog im roten CI-Lauf ist aus dem gleichen Fehlerbild geschlossen, die Diagnose des Laufs (Artefakt 18146043745) ist nicht angesehen. Das dritte Kriterium ist örtlich erfüllt und bleibt bis zum grünen CI-Lauf offen.
- 2026-12-29, Nachtrag aus der unabhängigen Prüfung, behoben in `3370cabe9b`; sieben neue Fälle in `ReviewActions.reload.test.ts`, vorher rot, jetzt grün:
  - **P2, neu durch `0b79a8377d`:** Während die Punkte des früheren Commits stehen blieben, galt deren Bestätigung für den neuen Commit, im Dialog und in der Übergabe an den Hauptprozess. Jetzt zählt in dieser Zeit keine Bestätigung, und beide Dialoge sperren, bis auch die Entscheidungen zu zusätzlichen Dateien geladen sind.
  - **Wartender Klick:** Nach einer halben Sekunde steht „Stand wird gelesen …“ in der Leiste, „Zurückgeben“ bleibt frei und löst das Warten ab, nach vier Sekunden fragt der Dialog. Sein Knopf bleibt gesperrt, bis der Stand gelesen ist.
  - **Neuer offener Punkt beim Nachladen:** Die Prüfseite sagt „Prüfstand geändert. Das Ticket wurde nicht abgenommen.“
  - **Weiter offen:** Bringt das Nachladen einen neuen offenen Punkt, während der Dialog „Zurückgeben“ offen ist, verschwindet der Dialog samt Text wie schon vor diesem Ticket (aus dem Code, nicht nachgestellt).
  - **Ungeprüft:** Windows, die CI und die neuen Hinweise in der laufenden App; sie sind nur mit Komponententests belegt. Die Läufe mit künstlich verzögerten Nachrichten galten `0b79a8377d` und sind nicht wiederholt.
- 2026-12-29, Nachträge aus der zweiten Prüfung, behoben in `be6b315161`:
  - „Zurückgeben“ wartet nicht mehr auf die Entscheidungen zu zusätzlichen Dateien und geht dann ohne Bestätigungen hinaus; die Sperre gilt nur für „Abnehmen“.
  - Der Hinweis „Das Ticket wurde nicht abgenommen“ erscheint auch, wenn ein neuer Punkt den offenen Dialog „Abnehmen“ wegnimmt, und nicht, wenn der Mensch beim Warten selbst zu einem Punkt geht. Ein Test hält fest, wann er wieder verschwindet.
  - Beim Laden zeigt die geführte Prüfung eine Bestätigung des früheren Stands nicht als erfüllt; für denselben Commit gilt sie danach wieder.
  - Der verlorene Auftrag im Dialog „Zurückgeben“ (oben als offen genannt) ist nachgestellt und mit workflow-board/100 behoben.
  - **Ungeprüft:** Windows, die CI und die Hinweise in der laufenden App.
- 2026-12-29, dritter Nachtrag, umgesetzt in `68fec99f35`: Ob eine Bestätigung zählt, entscheidet jetzt ihr Commit, nicht mehr, ob gerade geladen wird. Damit entfällt das Flackern „Erfüllt · manuell“ zu „Nicht gesichtet“ beim Nachladen desselben Commits, und beim Zurückgeben geht sie mit, auch wenn die Entscheidungen noch laden. Für einen anderen oder unbekannten Commit zählt sie nie. Solange der Worktree selbst gelesen wird, bleibt nur die Anzeige am Punkt stehen; die Zähler gehen solange zurück, und beide Dialoge sind gesperrt. Beim Zurückgeben fehlt nach Durchsicht des Codes nichts mehr, darum steht dort kein weiterer Hinweis. App-Test `--files=08` unter Linux auf diesem Stand: 16 bestanden. Ungeprüft: Windows und die CI.
- 2026-12-30, zum dritten Mal rot, jetzt unter Linux und trotz `aria-busy` (Lauf 52765638344, `4b1e4bae65`, „E2E (Linux) / Electron (2/3)“, einzeln grün). Wieder das zweite `quick()` nach „Rückgängig“: Der Titel bleibt „#02 Geführt“. Das Warten auf den Ladezustand reicht also nicht; die Ursache ist offen.
