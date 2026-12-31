---
stage: verify
---

# 26: Unter Windows fehlen Ergebnisse und Automatik von Checks

**What to build:** Agenten, Handy und die Checks am Pull Request sehen auch unter Windows, wie ein Check ausging und ob er von selbst startet. Heute läuft der Check dort und besteht, aber sein Lauf und seine Automatik sind ausgeblendet.

**Type:** bug

**Blocked by:** None

**Status:** ready-for-agent

## Hinweise

- Gefunden im Nachtlauf 52876065423, belegt mit zwei Diagnoseläufen unter Windows (52917637420, 52919282464).
- `viewsSeenBy` (`src/main/workflow/runs/library-seen.ts`) fragt je Lauf, ob die Datei seiner Fassung in Minimaps Datenordner liegt. Die Fassung eines Checks heißt `checks:<name>@<fassung>.published.bpmn` und ist keine Datei. Unter Windows gilt ein noch nicht vorhandener Name mit Doppelpunkt als unklar und damit als gesperrt (`src/main/data-folder/rule.ts`).
- Die Sperre selbst bleibt, wie sie ist. Ausgenommen ist nur ein Name, der genau zur Fassung passt und unter dem im Ordner der Workflows nichts liegt; für ihn zählt der Ordner.

## Abnahmekriterien

- [x] Unter Windows sehen Agent, Handy und Erweiterung den Lauf eines Checks und seine Automatik.
  - Prüfung: critical · Unit-Test mit den Regeln von Windows und Windows-Lauf der zwei E2E-Dateien · manual
  - Beleg: `library-seen.test.ts` (win32, darwin, posix; Agent, Gerät, Erweiterung) und Windows-Lauf 52922326285: `check-am-handy-einrichten` und `check-vom-handy-freigeben` je 3 von 3
- [x] Ein Workflow, der in Minimaps Datenordner liegt, bleibt für sie auf jedem System unsichtbar, auch wenn er wie die Fassung einer Erweiterung heißt oder der ganze Ordner dorthin führt.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: `library-seen.test.ts` und `contributed-versions.platform.test.ts` mit echten Verweisen (örtlich unter Linux)
- [x] Lässt sich nicht feststellen, ob es eine solche Datei gibt, bleibt es bei der bisherigen Antwort.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: `library-seen.test.ts`, Grund `outside`

## Comments

- Windows-Lauf 52922326285 (31.12.2026), am Stand vor dem Einarbeiten des Gegenlesens; danach änderte sich an der Laufzeit nur, dass die Tasten schon beim Umschalten fürs Prozessende angemeldet sind.
