# 37: Zahlen im Kopf einer PR-Akte ändern beim Speichern ihre Schreibweise

**What to build:** Steht im Kopf eines Datensatzes unter `.minimap/pull-requests/` ein Wert ohne Anführungszeichen, der wie eine Zahl aussieht, schreibt ihn der nächste Schritt anders zurück: Aus `0042` wird `42`, aus `1.10` wird `1.1`. Im Skript trifft es auch Branch und Titel; die Akte nennt danach einen anderen Branch.

**Type:** bug

**Status:** needs-triage

**Blocked by:** 27

## Was passiert

Steht im Kopf eines Datensatzes unter `.minimap/pull-requests/` ein Wert ohne Anführungszeichen, der wie eine Zahl aussieht, schreibt ihn der nächste Schritt anders zurück: Aus `0042` wird `42`, aus `1.10` wird `1.1`. Im Skript trifft es auch Branch und Titel; die Akte nennt danach einen anderen Branch.

Alle Schritte melden Erfolg, und die alte Schreibweise steht nirgends mehr. Nachgestellt sind:

| In der Akte | Danach |
| --- | --- |
| `0042` | `42` |
| `1.10` | `1.1` |
| `1234e5` | `123400000` |
| `0x2A` | `42` |
| `+5` | `5` |
| `1e-3` | `0.001` |
| `12345678901234567890` | `12345678901234567000`, im Umbau (PR #369) stattdessen abgelehnt |

- **Skript:** `pr-record.mjs` ändert so jedes Feld, das ein Schritt behält, mit `--set`, `--sync`, `--triage` und `--migrate`. Aus `branch: 0042` wird mit `--set --stage design` `branch: 42`, aus `title: 1.10` wird `title: 1.1` und die Überschrift `# 1.1`.
- **Minimap:** Betroffen sind Felder, die Minimap nicht kennt, auch in `claim` und in einem Blocker. Steht in `branch` oder `title` eine Zahl, liest Minimap die Akte nicht und schreibt sie deshalb auch nicht.

Minimap und das Skript setzen Texte selbst so, dass sie Text bleiben. Die Form entsteht von Hand, durch einen Agenten oder einen Formatierer.

Ursache: Beide lesen den Kopf mit `parse` als einfache Werte und schreiben ihn aus ihnen neu. Aus `0042` wird dabei die Zahl 42, und wie sie dastand, ist nicht mehr bekannt (`parseRecord`, `yaml` und `replaceFrontmatter` in `scripts/lib/pr-record.mjs`, `parseRecord` und `writeRecord` in `src/main/pull-requests/records.ts`). Im Umbau erkennt `readYamlHead` in `src/shared/yaml-head.ts` nur Zahlen, die JavaScript nicht genau hält; `0042` und `1.10` gelten dort als unverändert.

## Was passieren sollte

Ein Schritt ändert in der Akte nur, was er setzt (so auch [27](27-skript-verliert-felder-der-akte.md) und [31](31-stufenwechsel-stellt-alte-github-werte-her.md)). Ein Wert, den er nicht setzt, steht danach Zeichen für Zeichen da wie vorher.

## Offene Frage

Weder ein Ticket noch der Plan (`.scratch/architecture/specs/zielarchitektur.md`) entscheidet, was `branch: 0042` oder `title: 1.10` ohne Anführungszeichen bedeutet. Möglich sind:

- **Als Text lesen:** Der Branch heißt `0042`. Skript und Minimap finden die Akte darüber, und Minimap zeigt sie.
- **Als ungültig behandeln:** Minimap macht es so. Dann schreibt auch das Skript die Akte nicht und nennt Datei und Feld.

Heute liest das Skript den Branch als Zahl 42. Ein `--sync` für den Branch `0042` findet die Akte deshalb nicht und legt daneben eine zweite an, auf `main` und im Umbau.

## Schritte zum Nachstellen

1. In einem leeren Ordner eine gültige Akte `.minimap/pull-requests/pr-x-1234567.md` der Fassung 3 mit `github: null` und `branch: 0042` anlegen, ohne Anführungszeichen.
2. `node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --stage design --dir <ordner>` ausführen: Exit 0, in der Akte steht `branch: 42`.
3. In einem in Minimap geöffneten Ordner eine gültige Akte um das Feld `eigen: 1.10` ergänzen und in Minimap die Stufe ändern: Danach steht dort `eigen: 1.1`.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Je ein Test über das echte Skript und über `createPullRequests` mit echter Datei · manual
- [ ] Nach jedem Schritt, der eine vorhandene Akte schreibt, steht jede Zahl, die er nicht setzt, in derselben Schreibweise da: in einem unbekannten Feld, in `claim`, in einem Blocker, in einer Liste und in `github`. Im Skript gilt das für `--set` mit jedem seiner Schalter, `--sync`, den Aufruf mit PR ohne Schalter, `--triage` und `--migrate`, in Minimap für jeden Schritt, der die Akte speichert.
  - Prüfung: review · Test je Schritt mit allen Schreibweisen der Tabelle, dazu `-0`, `.inf` und `1_000` · manual
- [ ] Kein Schritt macht aus einem Branch, einer Basis, einem Titel oder einer ID einen anderen Wert. Entweder bleibt die Schreibweise stehen, oder die Datei bleibt bytegleich und die Meldung nennt sie; welches von beiden, folgt aus der Antwort auf die offene Frage.
  - Prüfung: review · Test je Feld mit `0042` und `1.10`, durch Skript und Minimap · manual
- [ ] Skript und Minimap behandeln eine Akte mit einer Zahl in einem dieser Felder so, wie der Nutzer die offene Frage beantwortet hat, beide gleich. Ein `--sync` für den Branch `0042` legt neben ihr keine zweite Akte an.
  - Prüfung: review · Dieselbe Akte mit beiden gelesen, danach `--sync` für ihren Branch · manual
- [ ] Eine Zahl, die JavaScript nicht genau hält, verändert kein Schritt.
  - Prüfung: standard · Test mit `12345678901234567890`; behalten oder ablehnen ist beides recht · manual
- [ ] Was in Anführungszeichen steht, bleibt Text, und wiederholtes Speichern ändert keine Schreibweise.
  - Prüfung: standard · `"0042"` und `"1.10"` durch jeden Schritt, zweimal gespeichert · manual

## Comments

26.12.2026 · Aus dem Review des Umbaus der Zielarchitektur (`.scratch/architecture/reviews/m2-akten.md` und `m2-akten-gesamt.md`, Branch `pr-369/reviews-m2`), dort Befund M2-38 (P1). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `259e0b62d`). Skript, mit echten Dateien: alle Schreibweisen der Tabelle bis auf die letzte mit `--migrate`, `0042` und `1.10` auch mit `--set`, `--sync` und `--triage`, die letzte mit `--triage`. Minimap: `0042`, `1.10` und `1234e5` nach einem Stufenwechsel über `createPullRequests` mit echter Datei und echtem Git, die übrigen und `claim` und Blocker nur mit `parseRecord` und `writeRecord`. Ersetzt war dabei die gemeldete Git-Version, die Oberfläche ist nicht geprüft.

26.12.2026 · Mit `branch: 0042` fehlt die Akte auf `main` in der Liste und zählt nur als nicht lesbar; im Umbau steht sie dort als ungültig mit Datei und Feld `branch`.

26.12.2026 · In den 66 Akten in `main` steht heute keine Zahl, die beim Speichern ihre Schreibweise änderte.

26.12.2026 · Blockiert durch 27: Auf `main` entfernen `--set` und `--sync` unbekannte Felder noch ganz, ihre Schreibweise lässt sich dort erst danach prüfen. Im Umbau ist 27 gebaut und steht in der Prüfspalte. Kein vorhandenes Ticket deckt den Fehler ab: 27 verlangt denselben Wert, nicht dieselbe Schreibweise, und 42 ist derselbe Wert wie `0042`. Verwandt ist [32](32-kommentare-im-kopf-der-akte-gehen-verloren.md): Auch die Kommentare gehen verloren, weil der Kopf aus einfachen Werten neu entsteht. Wer eines baut, prüft die Kriterien des anderen mit.
