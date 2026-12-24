# 58: Kern-Erweiterungen rufen Git und Worktrees über den Katalog

**What to build:** Vier Kern-Erweiterungen (`worktrees`, `inbox`, `interactions`, `pull-requests`) rufen Git und die Worktrees über Operationen des Katalogs statt über `core`.

**Type:** task

**Blocked by:** 56, agenten-zugriff/48, git/08, git/09, sessions/71, git/18, git/12, git/16, git/15

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 140

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (8 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `worktrees`: `worktrees`, `worktreeHolds`, `git`, `gitFiles`; `inbox`: `gitFiles`, `git`; `interactions`: `worktrees`; `pull-requests`: `git`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereich Git); die Erweiterung ruft das Tor als Art `plugin`. Fehlt eine Operation, weil kein Eintrag des Fenstervertrags sie trägt, legt dieses Ticket sie an, mit der Stufe, die die Einordnung des Bereichs für gleichartige Einträge nennt.
  - Prüfung: critical · Test je Operation mit einem Aufrufer der Art `plugin`; neu angelegte Operationen stehen unter `## Comments` · manual
- [ ] Aufräumen und Entfernen eines Worktrees prüfen hinter der Operation, ob Sessions, Shells, ein Start oder eine Vorbereitung ihn halten; `worktrees` reicht `held` nicht mehr selbst.
  - Prüfung: critical · Test: Entfernen eines gehaltenen Worktrees antwortet mit einem geschlossenen Grund · manual
- [ ] Die Schreibreservierung vor Push, Merge und Ticket-Kopie (`nativeFolders.claimWriter` in `pull-requests`) läuft über die Schreibreservierung der Sessions (A24).
  - Prüfung: critical · Test mit einer nativen Session, die in derselben Arbeitskopie schreibt · manual
- [ ] Die 8 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `worktrees`, `inbox`, `interactions`, `pull-requests`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
