---
stage: verify
---

# 11: Die Vorbereitung eines Worktrees hängt an Umgebung und Worktree, nicht an Fenster und `requestId`

**What to build:** Die Vorbereitung eines Worktrees (`git.prepareWorktree`) wird je Umgebung und Worktree unter einer eigenen Kennung geführt und lässt sich ohne Fenster starten, beobachten und abbrechen; heute hängt sie an Verbindung und `requestId` eines Fensters.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97, 107

**Anforderungen:** A2, A4, A25, A26

Erhebung: [Git, Worktrees und Pull Requests](../../architecture/research/einordnung/a-git.md), „Tiefe Bindung an ein Fenster“ (2). Das Feld `approved` bleibt in diesem Ticket; die Trennung von Zulassen und Ausführen baut 17, die Operationen 18.

## Abnahmekriterien

- [x] Der Dienst führt eine Vorbereitung je Umgebung und Worktree unter einer Kennung, die der Kern vergibt. Start, Abbruch und Schritte (`copying`, `setup`) nehmen keine Verbindung eines Fensters. Je Worktree läuft höchstens eine Vorbereitung.
  - Prüfung: standard · Unit-Test des Dienstes; Test: zweiter Start für denselben Worktree wird abgewiesen · manual
  - Beleg: test · `tests/unit/main/git/preparation-runs.test.ts` grün: eigene Kennung je Vorbereitung, der zweite Start für denselben Worktree ist `busy`, ein anderer Worktree läuft daneben · 169220b7
- [x] Die Schritte einer Vorbereitung sind ohne Fenster lesbar; das Fenster bekommt `git.preparation` wie heute.
  - Prüfung: standard · Test: Schritte einer Vorbereitung ohne Fenster lesen · manual
  - Beleg: test · `tests/unit/main/git/preparation-runs.test.ts` („die Schritte sind ohne Fenster lesbar“) und `tests/unit/main/ipc/plugins/git/routes/git.test.ts` grün · 169220b7
- [ ] Die Prüfung `permitted` fragt am Dienst nach Umgebung und Worktree, nicht ob das rufende Fenster noch offen ist. Endet die Umgebung, bricht die Vorbereitung ab, und kein Prozess bleibt, unter Windows, macOS und Linux.
  - Prüfung: critical · Test: Umgebung endet in der Phase `setup`; dazu ein `*.platform.test.ts` · manual
  - Beleg: test · `tests/unit/main/git/preparation-runs.platform.test.ts` grün unter Linux: Die Umgebung endet in der Phase `setup`, danach lebt weder das Programm noch sein Kind; macOS und Windows fahren ihn in den Plattform-Jobs · 169220b7
- [x] Ein Abbruch trifft die Vorbereitung nach ihrer Kennung, gleich von welchem Aufrufer; `worktrees.cleanUp` wartet weiter auf eine laufende Vorbereitung (`worktreeHolds`).
  - Prüfung: standard · Test: Abbruch durch einen zweiten Aufrufer; Aufräumen während einer Vorbereitung · manual
  - Beleg: test · `tests/unit/main/git/preparation-runs.test.ts` („abbrechen kann jeder“) und `git.test.ts` („eine laufende Vorbereitung hält den Worktree“) grün · 169220b7
- [x] Im Fenster ändert sich nichts: „Vorbereiten“, „Ausführen“ nach der Zustimmung und „Abbrechen“ arbeiten wie bisher.
  - Prüfung: standard · Bestehende Tests der Vorbereitung laufen; die betroffenen E2E-Journeys · manual
  - Beleg: test · bisherige Tests der Vorbereitung unverändert grün (`git.test.ts`, `prepare-again.test.ts`, `prepare-worktree.test.ts`, `remote-control/worktrees.test.ts`); E2E `--files=08` unter Linux: 16 von 16 · 169220b7

## Comments

- 2026-12-28, gebaut in `169220b7` auf git/10: `src/main/git/preparation-runs.ts`, einmal je Erweiterung `git`. Das Gerät vom Handy (`device-sessions/worktrees.ts`) nimmt weiter `prepareAgain` direkt; „höchstens eine je Worktree“ gilt über beide.
  - **Eine Folge des dritten Kriteriums:** Schließt das Fenster, das sie startete, während die Umgebung in einem anderen Fenster offen ist, läuft die Vorbereitung jetzt zu Ende, und der Worktree gilt als vorbereitet. Bisher lief der angefangene Befehl noch zu Ende, danach endete sie mit `denied`. Schließt das letzte Fenster, endet sie mit der Umgebung.
  - Das dritte Kriterium bleibt offen, bis der Plattform-Test auch unter macOS und Windows grün war.
- Nicht geprüft: Windows, macOS, laufende App. Keine E2E-Journey klickt „Vorbereiten“ an einem vorhandenen Worktree.
