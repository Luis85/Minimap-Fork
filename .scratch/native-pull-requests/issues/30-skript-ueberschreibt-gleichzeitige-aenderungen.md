# 30: Skript für PR-Akten überschreibt gleichzeitige Änderungen

**What to build:** Ändert jemand einen Datensatz unter `.minimap/pull-requests/`, während `pr-record.mjs` ihn bearbeitet, schreibt das Skript seinen älteren Stand darüber. Die andere Änderung ist weg, und das Skript meldet Erfolg.

**Type:** bug

**Status:** needs-triage

## Was passiert

Ändert jemand einen Datensatz unter `.minimap/pull-requests/`, während `pr-record.mjs` ihn bearbeitet, schreibt das Skript seinen älteren Stand darüber. Die andere Änderung ist weg, und das Skript meldet Erfolg.

Es trifft zwei Aufrufe des Skripts zugleich, etwa aus zwei Sessions im selben Worktree, und ebenso eine Änderung durch Minimap, einen Agenten oder einen Editor. `--set` und `--sync` verlieren die ganze fremde Änderung, `--migrate` die im Kopf der Akte und, wenn es die Datei dabei umbenennt, ebenfalls die ganze. Nur `--triage` vergleicht vor dem Schreiben und bricht ab.

Scheitert das Schreiben mittendrin, etwa bei voller Platte, meldet das Skript zwar einen Fehler, aber die Akte ist abgeschnitten und der Rest verloren.

Ursache: `write` und `migrateAll` in `.claude/skills/claim-pr/pr-record.mjs` prüfen nicht, ob die Datei noch die gelesene ist, und schreiben mit `writeFileSync` direkt in sie hinein. `triage` prüft, schreibt aber ebenso direkt. `writeChanged` in `.claude/skills/idea/idea.mjs` macht es bei der Akte einer Idee genauso wie `triage`.

## Was passieren sollte

Kein Skript überschreibt still eine fremde Änderung an einer Akte. Entweder stehen am Ende beide Änderungen in der Datei, oder der Aufruf scheitert, nennt den Grund und lässt die Datei, wie sie ist. Eine halb geschriebene Akte gibt es nie.

## Schritte zum Nachstellen

1. In einem leeren Ordner eine gültige Akte `.minimap/pull-requests/pr-x-1234567.md` der Fassung 3 mit `blocked_by: []` anlegen.
2. In einer Shell beide Aufrufe zugleich starten: `node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --block '#1' --dir <ordner> & node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --block '#2' --dir <ordner> & wait`.
3. Mit frischer Akte einige Male wiederholen: Beide Aufrufe enden mit 0, aber oft steht nur einer der Blocker in der Datei.
4. Für das abgebrochene Schreiben eine Akte von mehr als 2 KB nehmen und unter Linux in der Bash `(trap '' XFSZ; ulimit -f 2; node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --stage design --dir <ordner>)` ausführen: Das Skript meldet `EFBIG`, die Datei ist auf 2048 Byte gekürzt.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Test über das echte Skript, der die Akte zwischen Lesen und Schreiben gezielt ändert, statt auf einen Zufall zu warten · manual
- [ ] Laufen zwei Aufrufe zugleich auf derselben Akte, steht die Änderung jedes Aufrufs, der mit 0 endet, danach in der Datei. Das gilt für `--set`, `--sync`, den Aufruf mit PR ohne Schalter, `--triage`, `--migrate` und das Skript der Ideen, auch untereinander gemischt.
  - Prüfung: review · Je Paar von Aufrufen beide so angehalten, dass sie denselben Stand gelesen haben, dann weitergelassen; Exit-Codes gegen den Inhalt geprüft · manual
- [ ] Ändert, ersetzt oder löscht ein anderes Programm die Akte, nachdem einer dieser Aufrufe sie gelesen hat, geht davon nichts verloren: Der Aufruf übernimmt den neuen Stand oder scheitert mit einer Meldung, die Datei und Grund nennt. Dasselbe gilt beim Umbenennen, wenn unter dem neuen Namen inzwischen eine Datei liegt.
  - Prüfung: review · Je Aufruf mit einer fremden Änderung in Kopf und Text, einer gelöschten Akte und einer neu entstandenen Zieldatei, jeweils direkt vor dem letzten Vergleich des Skripts; ein kleiner Rest zwischen Vergleich und Ersetzen bleibt gegenüber Programmen ohne Sperre und ist im Kommentar des Codes benannt · manual
- [ ] Scheitert das Schreiben oder wird das Skript dabei beendet, ist die Akte bytegleich mit dem alten oder ganz auf dem neuen Stand, nie dazwischen. Ein Fehler beim Schreiben ergibt einen Exit-Code ungleich 0 und lässt keine Hilfsdatei zurück.
  - Prüfung: review · Je Aufruf aus dem zweiten Kriterium mit scheiterndem Schreiben und mit scheiterndem Ersetzen der Datei, dazu ein Abbruch von außen vor dem Ersetzen; Ordner davor und danach verglichen · manual
- [ ] Ein abgebrochener Aufruf hält spätere nicht dauerhaft auf, und was er zurücklässt, liest weder das Skript noch Minimap als Akte.
  - Prüfung: standard · Skript während des Schreibens hart beendet, danach derselbe Aufruf erneut und der Ordner von Minimap gelesen · manual
- [ ] Ohne gleichzeitige Änderung bleiben Ergebnis und Ausgabe jedes Aufrufs, wie sie sind.
  - Prüfung: standard · Vorhandene Tests in `tests/unit/scripts/` und `.claude/skills/idea/idea.test.mjs` unverändert grün · manual

## Comments

25.12.2026 · Aus dem Review des Umbaus der Zielarchitektur (`.scratch/architecture/reviews/m2-akten.md` auf PR #369), dort Befund M2-33 (P1). Der Fehler steckt schon in `main` (nachgestellt auf `b26e44f0d`) und bekommt nach Entscheidung E279 ein eigenes Ticket. Im Umbau (PR #369) ist die Behebung unter dieser Kennung vorgesehen und stand am 25.12.2026 dort noch auf „offen“; vor eigener Arbeit dort nachsehen, damit sie nicht doppelt entsteht. Die Freigabe des Tickets bleibt beim Nutzer.

25.12.2026 · Selbst nachgestellt: Bei 30 Paaren von `--set --block` meldeten beide Aufrufe jedes Mal Erfolg, in 16 Paaren fehlte danach ein Blocker (im Review 26 von 30). Mit einer fremden Änderung in Kopf und Text gleich nach dem ersten Lesen: `--set` und `--sync` verloren beide, `--migrate` die im Kopf (bei einer Datei, die noch nicht `<id>.md` heißt, auch die im Text), jeweils mit Exit 0; `--triage` brach mit Exit 1 ab und ließ die Datei stehen. Mit `ulimit -f 2` wurde aus einer Akte von 5 KB eine von 2048 Byte. Dass `idea.mjs` vergleicht, aber direkt schreibt, ist nur gelesen, nicht ausgeführt.

25.12.2026 · Vorschlag aus dem Review: in eine Temp-Datei schreiben und umbenennen, davor mit dem gelesenen Inhalt vergleichen, gegen zwei Skripte eine Sperrdatei. Minimap selbst schreibt nur auf die gelesene Version (`persist` in `src/main/pull-requests/files.ts`) und braucht hier keine Änderung.
