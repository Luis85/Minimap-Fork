# 113: E2E „nimmt die Schnellabnahme zurück“ wackelt unter Windows

**What to build:** Der Test wartet nach „Rückgängig“ auf den Zustand, in dem die App die Schnellabnahme wieder anbietet, statt sofort zu klicken.

**Type:** task

**Status:** needs-triage

## Befund

CI-Lauf 52306900774 im Fork, Commit `ed6621c2ad`, „Windows / Electron (2/3)“: `jobs/08-parallel-in-worktrees-arbeiten/abnahme-im-worktree.e2e.mjs`, Fall „führt über zwei Features, nimmt die Schnellabnahme zurück und wartet bei Schreibfehlern“. Im zweiten `quick()`, gleich nach „Rückgängig“, bleibt der Titel „#02 Geführt“ statt „Fremd“. Einzeln wiederholt war der Fall grün.

Aus dem Code, nicht nachgestellt: `ReviewActions.vue` schließt nur dann ohne Dialog ab, wenn `quickRequest()` beim Klick und nach dem Sichern der Notizen denselben Stand liefert. Lädt die App den Stand der Änderungen nach „Rückgängig“ noch neu, öffnet sie stattdessen den normalen Dialog. Das ist vorsichtig und verliert nichts. Der Test prüft vor dem Klick nur Texte, die auch vom alten Stand stammen können.

## Abnahmekriterien

- [x] Die Ursache ist nachgestellt, etwa mit einer verzögerten Antwort auf den Stand der Änderungen, oder widerlegt und ersetzt.
- [x] Der Test wartet auf einen sichtbaren Zustand, keine feste Zeit, und verlängert keine Frist.
- [ ] Zeigt die Nachstellung, dass ein Klick ganz ohne Wirkung bleibt, wird das in der App behoben, nicht im Test.

## Comments

- 2026-12-28, zum zweiten Mal rot (Lauf 52324483502, `b5de35f3aa`, einzeln grün). Ursache am Code belegt: „0 Dateien“ und „nachgewiesen“ stehen schon da, während die Entscheidungen zu zusätzlichen Dateien (`extras.ready`) und der Stand der unabhängigen Prüfung noch laden. So lange liefert `quickRequest` nichts, und die App öffnet den Dialog. Verloren geht nichts. Die Leiste der Entscheidung trägt jetzt `aria-busy`, bis beides da ist, und der Test wartet darauf. Der Ladezustand hat je einen Komponententest. Nicht nachgestellt: der App-Test selbst unter Last; das zeigt die CI unter Windows.
- 2026-12-30, zum dritten Mal rot, jetzt unter Linux und trotz `aria-busy` (Lauf 52765638344, `4b1e4bae65`, „E2E (Linux) / Electron (2/3)“, einzeln grün). Wieder das zweite `quick()` nach „Rückgängig“: Der Titel bleibt „#02 Geführt“. Das Warten auf den Ladezustand reicht also nicht; die Ursache ist offen.
