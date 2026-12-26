---
stage: verify
---

# 17: Projekt-Kit: Pull Requests, Workflows, Agenten, Spur und Umgebung

**What to build:** Das Projekt-Kit bekommt die übrigen lesenden Befehle aus E141.

**Type:** task

**Blocked by:** 10, 12, 13, 14, 16

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Teil 6.

## Abnahmekriterien

- [x] `prs`, `pr`, `workflows`, `agenten`, `spur` und `umgebung` antworten als Text und mit `--json`; `--json` nennt unlesbare Dateien unter `problems` mit einem Grund aus einer geschlossenen Menge.
  - Prüfung: standard · Test gegen das Projekt unter `fixtures/` · manual
  - Beleg: test · tests/unit/scripts/project-kit-abfragen.test.ts, je Befehl mit unlesbaren Dateien unter `problems`; CI-Lauf 51837270091 grün · 4576046ce
- [x] `spur <plan.md>` gibt für den Plan dieses Repositorys dasselbe aus wie `npm run wertstrom:spur`.
  - Prüfung: standard · Vergleich im Test · manual
  - Beleg: test · tests/unit/scripts/project-kit-abfragen.test.ts, „gibt für den Plan dieses Repositorys dasselbe aus wie npm run wertstrom:spur“; CI-Lauf 51837270091 grün · 4576046ce
- [x] `prs` zeigt den Stand des letzten Abgleichs mit dessen Datum und nennt als Wort, dass der lebende Stand von GitHub fehlt.
  - Prüfung: standard · Test der Ausgabe · manual
  - Beleg: test · tests/unit/scripts/project-kit-abfragen.test.ts, „prs zeigt den Stand des letzten Abgleichs mit Datum und sagt, dass der lebende Stand fehlt“; CI-Lauf 51837270091 grün · 4576046ce
- [x] Die lesbare Datei bleibt unter 700 KB.
  - Prüfung: review · Messung im Vergleichstest · manual
  - Beleg: test · tests/unit/scripts/project-kit-abfragen.test.ts, „bleibt unter 700 KB“; 615.800 Bytes laut Review; CI-Lauf 51837270091 grün · 4576046ce
- [x] `stand` nennt die offenen Pull Requests je Stufe, `blocker` je Pull Request seine Blocker, beides als Text und mit `--json`.
  - Prüfung: standard · Test gegen das Projekt unter `fixtures/` · manual
  - Beleg: test · tests/unit/scripts/project-kit-abfragen.test.ts, „stand zählt die offenen Pull Requests je Stufe“, „blocker nennt je offenem Pull Request seine Blocker“; CI-Lauf 51837270091 grün · 4576046ce
- [x] Eine Akte der Fassung 4 (gekoppelt mit Azure DevOps) nennt das Kit als nicht lesbar und lässt sie nicht still weg: `prs`, `pr`, `stand` und `blocker` nennen ihre Datei und den Grund als Text und in `--json` unter `problems` mit `unsupported-version`. Sie steht nie als „nur im Projekt“ da.
  - Prüfung: standard · Test je Befehl mit einer Akte der Fassung 4 · manual
  - Beleg: test · tests/unit/scripts/project-kit-abfragen.test.ts, „nennt eine mit Azure DevOps gekoppelte Akte (Fassung 4) als unbekannte Fassung“; CI-Lauf 51837270091 grün · 4576046ce

## Comments

- 2026-12-25 (Bau, Review von 10): Das letzte Kriterium ergänzt. Es stand schon in der Erhebung, Teil 6, und fehlte hier; 10 konnte es nicht bauen, weil der Parser der Akten erst mit 12 kam. Sprache der Ausgabe: Deutsch (E246).
- 2026-12-25 (Bau): Die lesbare Vorlage misst 587 KB (586 906 Byte) mit `yaml` und `@xmldom/xmldom`; `project-kit-abfragen.test.ts` hält sie unter 700 KB. Ein `prs` ohne Datum im Kopf der Akte sagt „Abgleich ohne Datum“, eine Akte ohne GitHub „nur im Projekt“. `blocker <bereich>` nennt nur Tickets, weil ein Pull Request zu keinem Bereich gehört.
- 2026-12-25 (Einordnung von #284): Kein Kriterium geändert. Das Kit nennt Releases nicht: E141 zählt zwölf Befehle auf, keiner davon liest `releases/plan/`. Rein lesbar wären sie (`readRelease` in `src/shared/releases/read.ts`). Es bleibt bei den zwölf (E141); jede Release-Datei ist auch ohne Minimap lesbar (ADR 0042).
- 2026-12-25 (Einordnung von #336): Drittes Kriterium auf beide Plattformen erweitert, letztes neu. Heute liest `scripts/project-kit/pull-requests.ts` nur `github`. Eine Akte mit Azure DevOps trägt weder die Zeit des Abgleichs noch Labels: „Abgleich ohne Datum“ gilt dort immer. Einen Befehl für das Backlog aus Azure DevOps gibt es nicht; es bleibt bei den zwölf (E141).
- 2026-12-25 (Entscheidung der Leitung, EIN336-5): Dieses Ticket ist in M1 gebaut, und das Kit lehnt Fassung 4 dort mit `unsupported-version` ab (`scripts/project-kit/pull-requests.ts` auf `pr-369/main-336`). Das dritte Kriterium hat darum wieder den Wortlaut von vor der Einordnung von #336. Das letzte verlangt, was gebaut ist: Die Akte wird genannt, nicht verschwiegen. Das Lesen der Fassung 4 steht mit beiden verschobenen Kriterien im vollen Wortlaut in [18](18-projekt-kit-liest-pull-requests-aus-azure-devops.md) (M4); verloren geht nichts.
- 2026-12-26, Haken nach dem Schnitt M1 (`4576046ce`, Paket „frei“, CI-Lauf 51837270091 grün). Alle Kriterien belegt.
