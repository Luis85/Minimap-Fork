# workflow-board/67, Nachprüfung durch das zweite Review

Vorher: [board-operationen.md](board-operationen.md), Urteil auf `26e0fadf6303dd9993472a9c32e6b775da93a50a`. Die Nachprüfung läuft auf `e17a6c971d955871fec1349cc9adc14da3867c6f` (`pr-369/befunde-board67-2`, enthält `4ff1d3559824c701df35ff423d6d8dc55e6967ec` und `stand-m2` 3ea4f1665). Ein Urteil gibt es noch nicht.

## M2-1 (P1, owner umbau): `board.create-ticket` ändert das CLI-Gesicht

- **Regel:** Kriterium 4 des Tickets: Der Diff ändert keine Datei der Gesichter, `src/shared/agent-api/cli-face.ts` ist dort genannt. E97: Braucht ein Gesicht für die drei Operationen eigenen Code neben dem Katalogeintrag, halten die Schritte nach dem Board an, bis der Nutzer neu entschieden hat.
- **Beleg:** `4ff1d3559824c701df35ff423d6d8dc55e6967ec` fügt in `cli-face.ts` `flagSchemaOf` ein. Anlass ist `feature: v.nullable(featureName)` in `src/shared/workflow/new-ticket.ts`; keine andere Operation des Katalogs unter `src/shared/agent-api/operations/` nutzt `nullable`. Ohne die Änderung gälte `--feature` als JSON, und `--feature checkout` wäre `invalid-input` (am Code gelesen, nicht nachgestellt). Die übrigen Gesichter aus dem Kriterium sind unverändert.
- **Einordnung:** Die Funktion ist allgemein und nennt das Board nicht. Nach dem Wortlaut verfehlt sie das Kriterium trotzdem, und das Ergebnis des Hypothesentests (workflow-board/68) hängt daran.
- **Entscheidung (Art-Director, 25. Dezember 2026, 18:19 UTC), sie ersetzt den Vorschlag darunter:** `cli-face.ts` gleicht wieder `stand-m2`; `board.create-ticket` verlangt `feature` als Text, ohne `null` und nicht weglassbar. „Ohne Feature“ kommt mit workflow-board/72 und agenten-zugriff/54.
- **Vorschlag:** `cli-face.ts` zurücknehmen. Im Katalogeintrag wird `feature` ein optionaler Text; fehlt er, legt der Handler das Ticket mit `feature: null` an, und die Beschreibung sagt es. Der Vertrag des Fensters bleibt, wie er ist. Dann geht „Ohne Feature“ auch mit Flags statt nur über JSON.

## M2-2 (P2, owner improvement): Neues Ticket in ein nur im Worktree eingestelltes Feature

- **Regel:** Ein eingestelltes Feature nimmt keine neue Arbeit an, so wie das Board es zeigt (BOARD67-1).
- **Beleg:** gemeldet von Improvement, am Code bestätigt, nicht nachgestellt: `src/main/workflow/write-ticket.ts:200` liest nur die `spec.md` des Ordners, in den geschrieben wird. Liegt das Feature im Hauptordner ohne `spec.md`, `map.md` und `issues/`, zeigt das Board es aus einem Worktree als eingestellt, und das Ticket entsteht trotzdem.
- **Entscheidung:** ablehnen mit `feature-sunset`. Hält das Paket nicht auf.

## M2-3 (P1, owner umbau): Regeltest zur Plattform-Suite ist rot

- **Regel:** Ein Test, der nach dem echten Betriebssystem überspringt, steht in `*.platform.test.ts` (`AGENTS.md`, `tests/lint/plattform-suite.test.ts`).
- **Beleg:** Projekt `lint` auf `e17a6c971d955871fec1349cc9adc14da3867c6f`: 1288 Tests grün, 1 rot. Genannt ist `tests/unit/main/ipc/routes/workflow.board-tickets.test.ts:187`, eine neue Datei dieses Pakets.
- **Vorschlag:** diesen Fall in eine Datei `*.platform.test.ts` daneben legen. Keine Ausnahme im Regeltest.
