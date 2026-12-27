---
stage: verify
---

# 13: Git: Datei eines Worktrees in der Vorschau zeigen

**What to build:** Ein Aufrufer zeigt eine Datei eines Worktrees in der Vorschau eines Fensters.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 12

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 121, 146, 97, 107

**Anforderungen:** A2, A4, A5

Einträge (1): `git.showWorktreeFile`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G6. Präfix der Operationen: `git.*` (E146). Fensterprivat und in keiner Gruppe: `git.openWorktreeFile` und `worktrees.openFolder` (E116); den Pfad eines Worktrees liefert der Strom der Worktrees aus 12.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `worktree-file.test.ts` grün: Fenster und CLI über einen Handler mit gleicher Antwort, die Route des Fensters durch das Tor; `serve-core.git-worktrees.test.ts`: die CLI gegen den Kern ohne Fenster · 217f4ebc
  - Beleg: test · `routes/git.test.ts` grün: Der Eintrag des Fensters behält Kennung und Antwortform · 217f4ebc
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Bestätigung im Ticket und in der Tabelle, vor dem Bau; Abweichung: Stufe `view` statt des Vorschlags `control` · 432afd77
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.git-worktrees.test.ts` grün: zwei Ordner ohne Fenster, je Token `no-window`; `worktree-file.test.ts`: Fenster und Worktree des anderen Ordners bleiben zu · 217f4ebc
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · `worktree-file.test.ts` grün: ohne „Ansicht“ `access-pending` für Client und Minimap-Agent, gleich was es gibt; die Antwort nennt keinen Inhalt · 217f4ebc
  - Beleg: test · `data-folder.platform.test.ts` grün: Zeile mit Probe; ein Pfad in Minimaps Datenordner ist für jeden außer dem Fenster `outside-scope` · 217f4ebc
- [x] `git.showWorktreeFile` wird eine Operation mit Wirkung `navigate` und Stufe `view` (E121); sie nimmt `slot` und antwortet ohne Fenster mit `no-window`.
  - Prüfung: standard · Test mit und ohne Fenster · manual
  - Beleg: test · `git-show.test.ts`, `worktree-file.test.ts` und `serve-core.status.test.ts` grün: Wirkung, Stufe und `slot`; mit und ohne Fenster · 217f4ebc
- [x] Sie zeigt nur Dateien aus Worktrees, die der Kern für diese Umgebung kennt; den Inhalt liefert weiter `preview.update`.
  - Prüfung: critical · Test mit einem Pfad außerhalb der Worktrees · manual
  - Beleg: test · `worktree-file.test.ts` grün: fremder Worktree, Hauptordner, Unterordner, `/etc`, Pfad und Verweis hinaus zeigen nichts; der Inhalt kommt nur als `preview.update` · 217f4ebc

## Comments

- 2026-12-26 (vor dem Bau, am Dienst bestätigt): `git.showWorktreeFile` ist `navigate`, antwortet mit einem Ergebnis und nimmt `slot`, wie die Tabelle sagt; die Operation heißt `git.show-worktree-file`. Abweichungen mit Grund, auch in der [Tabelle](../../architecture/research/einordnung/a-git.md) unter „am Dienst bestätigt für git/13“:
  - **Stufe:** Die Tabelle schlug `control` vor; E121 und das fünfte Kriterium sagen `view`.
  - **Feld:** Der Dienst öffnet kein Feld, er tauscht den Inhalt eines Feldes, das schon da ist. Welche Datei dort steht, weiß nur die Oberfläche: Zeigte ein anderer Aufrufer etwas Neues, endete der Wächter der sichtbaren Datei, oder ein fremder Text stünde unter ihrem Editor. Darum gilt wie bei `board.show-ticket-copy` (workflow-board/83): Für jeden außer dem Fenster muss das Feld diese Datei schon zeigen, sonst `not-visible`.
  - **Erster Blick:** Der Dienst kennt heute nur Worktrees, die ein Beobachter schon sah. Die Operation wartet den ersten Blick ab.
- 2026-12-26 (Bau, `217f4ebc`): Die Operation steht; wie sie arbeitet, sagt `docs/architecture.md` unter „Datei eines Worktrees zeigen“. Entscheidungen und Grenzen:
  - **Port:** Den Weg zu einem Feld gibt der neue Port `PreviewFields` (`src/main/ports/preview-fields.ts`); `board.show-ticket-copy` steht jetzt darauf, mit unverändertem Verhalten. Die Erweiterung `git` bekommt ihn als Glied `previewFields` statt des ganzen Vorschau-Wächters (`previews`); der Eintrag in `tests/lint/core-glieder-erlaubt.ts` ist ersetzt, nicht dazugekommen.
  - **Reihenfolge der Gründe:** Für andere als das Fenster kommt `outside-scope` zuerst, dann `not-visible`, erst danach `unknown-worktree` und `not-found`. So erfährt ein Aufrufer mit „Ansicht“ weder, ob es einen Worktree oder eine Datei gibt, noch ob der Nutzer eine gesperrte Datei ansieht.
  - **Fenster:** Kennung und Antwort des Eintrags bleiben (`shown`, `unknown`, `stale`). Neu ist nur, dass er den ersten Blick auf die Worktrees abwartet, statt davor `unknown` zu sagen.
- 2026-12-26 (Frage, zu bestätigen): Ein Agent kann eine Datei eines Worktrees nicht selbst in ein Feld bringen, das sie noch nicht zeigt; `git.show-worktree-file` liest sie dort nur neu. Das ist dieselbe Grenze wie in workflow-board/83. **Empfehlung:** so lassen und später `open.file` um den Worktree erweitern; es öffnet mit `control` ein Feld über die Oberfläche und schlägt nur vor, wenn der Nutzer beschäftigt ist.
- 2026-12-26 (nicht geprüft): E2E, Build samt Einstiegsbudget, die laufende App, macOS und Windows. Mit echtem Git blieben in diesem Container rot, wie ohne die Änderung erwartet (Git 2.43 statt 2.45): `events.real-git`, `checkout-state.real-git`, `explore.real-git`, `git-reading.real-git`, `rebase-plan.real-git` und `package-sources`.
