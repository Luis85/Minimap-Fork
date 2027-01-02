---
stage: verify
---

# 101: Einzelne Tickets haben eine feste Folge

**What to build:** Der Nutzer bringt Tickets in eine Reihenfolge über alle Features hinweg. Sie gilt auf jedem Gerät, und der Autopilot nimmt immer das oberste baubare.

**Type:** task

**Status:** claimed

Plan: Factories in Remote Control (`factory-am-handy.md` unter den Plänen von remote-control, noch nicht auf `main`) · Verwandt: remote-control/314 (zeigt und ändert die Folge am Handy), remote-control/327, 60 (Folge von Epics und Features)

**Anforderungen:** A6, A10

Das ist der Teil von remote-control/314 ohne Oberfläche, damit Autopilot und Umsetzer ihn vor der Ansicht nutzen können. Heute ordnet `src/shared/autopilot/queue.ts` nach Epic, Feature und dann der kleinsten Ticketnummer.

## Ablage

**Entschieden vom Nutzer am 1. Januar 2027** („ok“ gegenüber dem Solution Architekten): Die Folge liegt in einer eigenen Datei unter `.minimap/`. Name, Form und die Regeln unten sind die Empfehlung des Architekten: `.minimap/ticket-order.json` mit `version` und einer Liste `tickets`, je Zeile ein Eintrag `<bereich>/<nn>`. Darin steht nur, was jemand ausdrücklich geordnet hat; keine Stände, keine Umsetzer.

- **Nicht in `workflow.json`:** Die Folge ändert sich täglich, Spalten und Prompts selten. Eine gemeinsame Datei vermehrt Konflikte und Abweisungen wie in remote-control/327, und „ordnen“ ließe sich schlechter von „konfigurieren“ trennen.
- **Nicht im Ticket:** Umordnen träfe Dateien, die gerade in Ticket-Branches bearbeitet werden, und jeder Branch hätte einen anderen Rang.

Regeln:

1. Es gilt allein die Fassung im Hauptordner der Umgebung. Worktrees und Ticket-Branches ändern die Folge nicht.
2. Jede Änderung nennt den gelesenen Stand. Passt er nicht, wird nichts geschrieben und der neue Stand gezeigt.
3. Die Folge sagt, was zuerst kommt, nie, wer daran arbeitet. Ein Umsetzer schreibt die Datei nicht.
4. Erledigte, archivierte und fehlende Tickets überspringt der Leser. Entfernt werden sie erst beim nächsten Ordnen.
5. Ist die Datei unlesbar oder von einer neueren Fassung, gilt die heutige Ordnung, und Minimap sagt es. Überschrieben wird sie nicht.

**Mit dem Bau** kommt ein kurzes ADR, denn es ist ein neues Dateiformat im Projekt. Der Delivery Manager hat dafür die Nummer 0074 vergeben; der Architekt liest den Entwurf gegen.

**Grenze:** Ordnen schreibt eine uncommittete Datei; eine Cloud-Session sieht sie erst nach Commit und Push. Das Teilen auf Klick baut 102. Bis dahin bleibt für die Factories die Auftragsliste im Kanal maßgeblich. Ansicht und Ziehen am Handy gehören zu remote-control/314. Die reine Ordnung liegt in `src/shared/autopilot/`; den Anschluss in `src/main/autopilot/` vorher mit Codex 1 absprechen (Fork #40).

## Abnahmekriterien

- [x] Geordnete Tickets kommen zuerst, in ihrer Folge; alle übrigen danach wie heute nach Epic, Feature und Nummer.
  - Prüfung: critical · Unit-Test
  - Beleg: test · tests/unit/shared/autopilot/queue.order.test.ts, „Geordnete Tickets kommen zuerst, in ihrer Folge …“; CI-Lauf 53268622517 grün · b79fe98925
- [x] Ist das oberste Ticket blockiert, ungeklärt oder schon in Arbeit, nimmt der Autopilot das nächste baubare. Die Folge bleibt dabei gleich.
  - Prüfung: critical · Unit-Test je Fall
  - Beleg: test · tests/unit/shared/autopilot/queue.order.test.ts, „Ist das oberste Ticket nicht zu bauen, kommt das nächste …“, je Fall; tests/unit/main/autopilot/ticket-order.test.ts; Fastlane in tests/unit/main/autopilot/lane-starts.test.ts; CI-Lauf 53268622517 grün · b79fe98925
- [x] Die Folge lässt sich lesen und ändern wie die der Features, über Fenster und CLI gleich. Ein Agent darf sie lesen; ob er sie ändern darf, folgt der Regel für Features.
  - Prüfung: critical · Vertragstest je Aufrufer
  - Beleg: test · tests/unit/main/app/ticket-order-parity.test.ts, „Der Vertrag über …“ und „Rechte wie bei den Features“; CI-Lauf 53268622517 grün · b79fe98925
- [x] Ordnen zwei Geräte zugleich, geht nichts still verloren.
  - Prüfung: critical · Test am Hauptprozess
  - Beleg: test · tests/unit/main/app/ticket-order-parity.test.ts, „Zwei Geräte ordnen zugleich“; CI-Lauf 53268622517 grün · b79fe98925
- [x] Erledigte, archivierte und fehlende Tickets werden übersprungen, auch nach dem Umbenennen eines Bereichs; der Autopilot hält nicht an, und Lesen schreibt nichts.
  - Prüfung: critical · Unit-Test je Fall
  - Beleg: test · tests/unit/main/app/ticket-order-parity.test.ts, „lässt Erledigtes und Fehlendes weg …“ und „Lesen schreibt nichts …“; tests/unit/shared/autopilot/queue.order.test.ts, „Fehlende Tickets und ein umbenannter Bereich halten nichts auf“; CI-Lauf 53268622517 grün · b79fe98925
- [x] Eine abweichende Fassung in einem Worktree ändert nichts an der Folge.
  - Prüfung: critical · Test am Hauptprozess mit zwei Ordnern
  - Beleg: test · tests/unit/main/app/ticket-order-folders.platform.test.ts, „eine abweichende Fassung im Worktree ordnet nichts …“; CI-Lauf 53268622517 grün · b79fe98925
- [x] Ist die Datei unlesbar oder von einer neueren Fassung, gilt die Ordnung nach Epic, Feature und Nummer. Minimap nennt den Grund und überschreibt die Datei nicht.
  - Prüfung: critical · Unit-Test je Fall
  - Beleg: test · tests/unit/main/app/ticket-order-parity.test.ts, „überschreibt eine Datei nie, die … ist …“; tests/unit/renderer/src/components/workflow/FeatureProblems.test.ts; CI-Lauf 53268622517 grün · b79fe98925
- [x] Format, ADR und `docs/agents/issue-tracker.md` beschreiben die Datei und ihre Regeln.
  - Prüfung: review · Dokumente im Diff
  - Beleg: review · ADR 0074, docs/agents/issue-tracker.md („Order of single tickets“), docs/breaking-changes.md; gelesen vom Delivery Manager; CI-Lauf 53268622517 grün · b79fe98925
- [x] Es geht in einem Ordner ohne Git-Repository.
  - Prüfung: standard · Test am Hauptprozess
  - Beleg: test · tests/unit/main/app/ticket-order-folders.platform.test.ts, „Im Kern ohne Fenster, in einem Ordner ohne Git-Repository“; CI-Lauf 53268622517 grün · b79fe98925

## Comments

- 2027-01-02, Umsetzung (Claude Cloud Factory): Gebaut auf `7904251941`, Entwurf Fork #56. Die Kriterien bleiben offen, bis „Entwurf grün“ vorliegt: Während des Baus kam das Hauptprojekt #472 nach `main`, der Entwurf hat dort zwei Textkonflikte, und solange startet GitHub keinen Lauf.
  - **Form:** `.minimap/ticket-order.json`, gelesen mit `board.ticket-order` („Sehen“), geändert mit `board.order-tickets` („Steuern“, wie die Rangfolge der Features). Der Aufrufer schickt die ganze Folge und den gelesenen Stand. Gründe: `revision-changed`, `order-unreadable`, `write-failed`, `outside-scope`.
  - **Belege je Kriterium** (alle grün, und vorher rot ohne die Änderung oder nach dem Zurücknehmen der Regel):
    1. Folge zuerst: `tests/unit/shared/autopilot/queue.order.test.ts`, `tests/unit/main/autopilot/ticket-order.test.ts` (auch vor freigegebenen Pull Requests).
    2. Nächstes baubares, je Fall: dieselben zwei Dateien.
    3. Fenster, CLI und Agent: `tests/unit/main/app/ticket-order-parity.test.ts`.
    4. Zwei Geräte zugleich, auch gegen ein anderes Programm: dieselbe Datei.
    5. Erledigt, archiviert, fehlend, Bereich umbenannt, Lesen schreibt nichts: `queue.order.test.ts`, `tests/unit/shared/workflow/ticket-order.test.ts`, `ticket-order-parity.test.ts`.
    6. Abweichende Fassung im Worktree: `tests/unit/main/app/ticket-order-folders.platform.test.ts` mit zwei Ordnern.
    7. Unlesbar oder neuer: `ticket-order.test.ts`, `ticket-order-parity.test.ts`, der Hinweis im Feature Backlog in `FeatureProblems.test.ts`.
    8. Dokumente: ADR 0074, `docs/agents/issue-tracker.md` („Order of single tickets“), `GLOSSARY.md`.
    9. Ohne Git-Repository: `ticket-order-folders.platform.test.ts` am Kern ohne Fenster.
  - **Lokal** (Linux): Typen, `quality:change`, `quality:static` und `check:push` bestanden. `check:fast` über alle betroffenen Tests: 43 272 bestanden, 82 rot. 81 davon sind auf dem Ausgangspunkt `5115a0e47c` genauso rot (root und altes Git), der letzte (`AgentChats`, Zeitgrenze unter Last) ist einzeln grün. E2E, ganze erste Stufe (284 Fälle): 6 rot, dieselben 6 auf dem Ausgangspunkt.
  - **Grenze:** Nennt Git nicht jeden Worktree, kann ein Ticket, das es nur dort gibt, beim Ordnen herausfallen; die Antwort nennt es unter `dropped`.
  - **Nicht geprüft:** macOS und Windows; der Hinweis in der laufenden App nur als Komponententest.

**2. Januar 2027, nach der unabhängigen Durchsicht:** kein P1, zwei P2, vier P3.

- **Behoben (P2):** Beim Ordnen fiel ein Ticket heraus, das nur gerade nicht lesbar war, weil es in einem Worktree liegt, der sich nicht oder nur zum Teil lesen ließ, oder weil `.minimap/workflow.json` unlesbar war. Es bleibt jetzt in der Folge. Zwei neue Tests, ohne die Korrektur rot.
- **Beschrieben (P2):** Teilen sich zwei Tickets eines Bereichs eine Nummer, meint der Eintrag beide, auch wenn eines erledigt ist. Das steht jetzt im ADR und in `docs/agents/issue-tracker.md`.
- **Behoben (P3):** Ordnen verwirft nicht mehr die Merkstände aller Worktrees. Der Skill `ready-for-orchestrator` nennt die Folge.
- **Offen (P3):** Eine von Hand geschriebene Zeile, die kein Ticket nennt, wird ohne Meldung übersprungen und fällt beim nächsten Ordnen heraus.

**2. Januar 2027, nach der Prüfung durch den Delivery Manager auf `852e9d1e45`:** ein P2, fünf P3.

- **Behoben (P2):** Hatte ein Pull Request nur noch einen freien Platz, bekam ihn das oberste Ticket der Folge, auch wenn ein Ticket der Fastlane wartete. Jetzt geht die Fastlane vor, wie ADR 0074 es sagt.
- **Behoben (P3):** Ordnet ein Agent, bleiben Einträge, deren Tickets nur ihm verborgen sind. Bereiche über der Grenze des Boards werden in jeder Unicode-Form erkannt. `worktreesUnread` ist beschrieben.
- **Folgeticket 104 (P3):** Hinweis auf eine unlesbare Folge in der Autopilot-Ansicht; Meldung bei Zeilen, die kein Ticket nennen.

- 2027-01-02, in die Prüfspalte: „Entwurf grün“ auf b79fe98925 (Lauf 53268622517). Delivery Manager: kein Befund. Offen ist die Bestätigung des Architekten zu ADR 0074. Nicht geprüft sind macOS, Windows und der Hinweis in der laufenden App.
