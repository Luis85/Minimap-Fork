# 58: Kern-Erweiterungen rufen Git und Worktrees über den Katalog

**What to build:** Fünf Kern-Erweiterungen (`git`, `worktrees`, `inbox`, `interactions`, `pull-requests`) erreichen Git, die Worktrees und die Prüfstände der Dateien über Operationen des Katalogs statt über `core`.

**Type:** task

**Blocked by:** 56, agenten-zugriff/48, git/08, git/09, sessions/71, git/18, git/12, git/16, git/15, sessions/92, sessions/81, sessions/88

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 140, 161, 162, 165, 183, 192

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (10 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `git`: `reviewProfile`, `worktreeHolds`; `worktrees`: `worktrees`, `worktreeHolds`, `git`, `gitFiles`; `inbox`: `gitFiles`, `git`; `interactions`: `worktrees`; `pull-requests`: `git`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). `worktreeHolds` entsteht einmal in `src/main/ipc/routes/all.ts:115` und stand in der ersten Fassung mit zwei Zielen; beide Einträge fallen hier.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereich Git) und steht unter `calls` in den Daten der Erweiterung (E162, E183). Ein Handler ruft das Tor mit dem Aufrufer seiner Anfrage; nur Arbeit ohne Aufrufer (Takt, Start, Beobachter) läuft als `plugin` (E161). Welche Operation welchen Eintrag ersetzt und welches Ticket sie baut, steht in Abschnitt 9 der Einordnung; eine Operation, die dort nicht steht, legt dieses Ticket nicht an, sie steht als Frage unter `## Comments`.
  - Prüfung: critical · Test je Operation mit dem Aufrufer der Anfrage (Fenster und `minimap-agent`) und mit einem Takt als `plugin`; Test: Eine Operation außerhalb von `calls` wird abgewiesen · manual
- [ ] Vorbereiten, Aufräumen und Entfernen eines Worktrees prüfen hinter der Operation, ob Sessions, Shells, ein Start oder eine Vorbereitung ihn halten; weder `worktrees` noch `git` reichen `held` selbst. Die Prüfung hat einen Eigentümer, den Bereich Git (`src/main/git/worktree-holds.ts`).
  - Prüfung: critical · Test: Entfernen und Vorbereiten eines gehaltenen Worktrees antworten mit einem geschlossenen Grund · manual
- [ ] Die Schreibreservierung vor Push, Merge und Ticket-Kopie (`claimWriter` in `pull-requests`) läuft über `sessions.claimFolder` (A24).
  - Prüfung: critical · Test mit einer nativen Session, die in derselben Arbeitskopie schreibt · manual
- [ ] Die Handler von `git.fileReview` und `git.saveFileReview` liegen beim Port `reviewProfile` im Kern (E165, Frage 4 der Einordnung); der Haupt-Teil von Git hält das Dokument nicht.
  - Prüfung: critical · Typecheck; Test der beiden Operationen · manual
- [ ] Die Felder aus Lücke L9 der Einordnung, die `worktrees` und `inbox` lesen (Kennung eines Worktrees, Art eines Eintrags, `trackedInbox`, `tip`), trägt die Antwort von `git.watchWorktrees` oder `git.watchCheckout`.
  - Prüfung: standard · Test je Feld · manual
- [ ] Die 10 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `git`, `worktrees`, `inbox`, `interactions`, `pull-requests`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
