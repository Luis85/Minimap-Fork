# 17: Projekt-Kit: Pull Requests, Workflows, Agenten, Spur und Umgebung

**What to build:** Das Projekt-Kit bekommt die übrigen lesenden Befehle aus E141.

**Type:** task

**Blocked by:** 10, 12, 13, 14, 16

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Teil 6.

## Abnahmekriterien

- [ ] `prs`, `pr`, `workflows`, `agenten`, `spur` und `umgebung` antworten als Text und mit `--json`; `--json` nennt unlesbare Dateien unter `problems` mit einem Grund aus einer geschlossenen Menge.
  - Prüfung: standard · Test gegen das Projekt unter `fixtures/` · manual
- [ ] `spur <plan.md>` gibt für den Plan dieses Repositorys dasselbe aus wie `npm run wertstrom:spur`.
  - Prüfung: standard · Vergleich im Test · manual
- [ ] `prs` zeigt den Stand des letzten Abgleichs mit dessen Datum und nennt als Wort, dass der lebende Stand der Plattform (GitHub oder Azure DevOps) fehlt.
  - Prüfung: standard · Test der Ausgabe · manual
- [ ] Die lesbare Datei bleibt unter 700 KB.
  - Prüfung: review · Messung im Vergleichstest · manual
- [ ] `stand` nennt die offenen Pull Requests je Stufe, `blocker` je Pull Request seine Blocker, beides als Text und mit `--json`.
  - Prüfung: standard · Test gegen das Projekt unter `fixtures/` · manual
- [ ] `prs`, `pr` und `stand` nennen je Pull Request die Plattform als Wort und die Nummer in deren Form (`#12`, `!12`), als Text und mit `--json`. Ein mit Azure DevOps gekoppelter Pull Request steht nie als „nur im Projekt“ da und nie unter `problems`.
  - Prüfung: standard · Test gegen Akten der Fassungen 3 und 4 unter `fixtures/` · manual

## Comments

- 2026-12-25 (Bau, Review von 10): Das letzte Kriterium ergänzt. Es stand schon in der Erhebung, Teil 6, und fehlte hier; 10 konnte es nicht bauen, weil der Parser der Akten erst mit 12 kam. Sprache der Ausgabe: Deutsch (E246).
- 2026-12-25 (Bau): Die lesbare Vorlage misst 587 KB (586 906 Byte) mit `yaml` und `@xmldom/xmldom`; `project-kit-abfragen.test.ts` hält sie unter 700 KB. Ein `prs` ohne Datum im Kopf der Akte sagt „Abgleich ohne Datum“, eine Akte ohne GitHub „nur im Projekt“. `blocker <bereich>` nennt nur Tickets, weil ein Pull Request zu keinem Bereich gehört.
- 2026-12-25 (Einordnung von #284): Kein Kriterium geändert. Das Kit nennt Releases nicht: E141 zählt zwölf Befehle auf, keiner davon liest `releases/plan/`. Rein lesbar wären sie (`readRelease` in `src/shared/releases/read.ts`). Es bleibt bei den zwölf (E141); jede Release-Datei ist auch ohne Minimap lesbar (ADR 0042).
- 2026-12-25 (Einordnung von #336): Drittes Kriterium auf beide Plattformen erweitert, letztes neu. Heute liest `scripts/project-kit/pull-requests.ts` nur `github`. Eine Akte mit Azure DevOps trägt weder die Zeit des Abgleichs noch Labels: „Abgleich ohne Datum“ gilt dort immer. Einen Befehl für das Backlog aus Azure DevOps gibt es nicht; es bleibt bei den zwölf (E141).
