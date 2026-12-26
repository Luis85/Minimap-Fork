# 71: Board lesen: Board, Konfiguration, Vorlagen und Projektkarte

**What to build:** Ein Aufrufer liest Board, Konfiguration, Vorlagen, Prüfverlauf und Projektkarte einer Umgebung ohne Fenster und beobachtet Board, Konfiguration, Vorlagen und Projektkarte als Strom.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, 67, 74

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 126, 146, 107

**Anforderungen:** A2, A4, A5

Einträge (10): `workflow.reviewHistory`, `workflow.show`, `workflow.config`, `workflow.checkRoot`, `workflow.ticketImage`, `workflow.templates`, `workflow.planTemplates`, `workflow.existing`, `projectMap.show`, `projectMap.plans`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B1. Präfix der Operationen: `board.*` (E146); die Namen legt das Ticket fest. In keiner Gruppe steht `workflow.createTicket`: Das Anlegen baut 67, die Angaben eines Bugs ergänzt 72.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/board-parity.test.ts und serve-core.board-reading.test.ts · 65ca1656
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.board-reading.test.ts: zwei Ordner, kein Fenster · 65ca1656
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · tests/unit/main/app/board-parity.test.ts (je Stufe) und data-folder/entries.platform.test.ts · 65ca1656
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · tests/unit/main/workflow/watch.test.ts, tests/unit/main/project-map/project-map.test.ts · 65ca1656
- [x] `workflow.show` wird ein Strom: Momentaufnahme und Änderungen ersetzen `workflow.snapshot`. `workflow.config` und `workflow.templates` liefern ihre Änderungen ebenso als Strom statt als `configChanged` und `templatesChanged`. Das Lesen des Boards als Ergebnis baut 67 und bleibt.
  - Prüfung: standard · Test je Strom: Momentaufnahme, Änderung nach einem Schreiben, Abmelden · manual
  - Beleg: test · tests/unit/main/workflow/watch.test.ts und tests/unit/main/app/serve-core.board-reading.test.ts · 65ca1656
- [x] Der Wächter des Basisordners, das Beobachten der Vorlagen und die Ansicht der Projektkarte gehören zur Umgebung, nicht zu einem Fenster. `projectMap.hide` wird das Abmelden vom Strom von `projectMap.show` (E126).
  - Prüfung: critical · Test: zwei Abonnenten, einer meldet sich ab, der andere bekommt weiter Änderungen; nach dem Ende der Umgebung bleibt kein Wächter · manual
  - Beleg: test · tests/unit/main/workflow/watch.test.ts: zwei Zuhörer, Ende der Umgebung; tests/unit/main/project-map/project-map.test.ts · 65ca1656
- [x] Ohne Fenster kennt das Board die Worktrees der Umgebung: `board.move-ticket` verschiebt die geltende Fassung eines Tickets, auch wenn sie in einem Worktree liegt, und `board.create-ticket` vergibt keine Nummer, die dort schon vergeben ist (Grenze aus 67).
  - Prüfung: critical · Test im Zusammenbau ohne Fenster mit einem Worktree: Verschieben ändert dessen Datei, nicht die im Hauptordner; Anlegen nimmt die nächste Nummer über alle Worktrees · manual
  - Beleg: test · tests/unit/main/app/serve-core.board.test.ts mit echtem Worktree · 65ca1656
- [x] `workflow.ticketImage` antwortet mit Bytes und Medientyp aus 74, nicht mit einer Adresse; `workflow.releaseTicketImage` bleibt beim Fenster.
  - Prüfung: standard · Test: gleiche Bytes wie die Datei; Gründe `missing`, `refused`, `tooLarge` · manual
  - Beleg: test · tests/unit/main/app/serve-core.board-reading.test.ts, tests/unit/main/ipc/routes/workflow.ticket-image.test.ts · 65ca1656
- [x] Der Strom des Boards nennt am Feature „Ohne Feature“ die Marke `withoutFeature`. Der Dienst der Releases (`src/main/releases/releases.ts`, heute über `board.watch.onSnapshot`) erfährt einen Wechsel des Basisordners von der Umgebung, auch ohne Fenster.
  - Prüfung: critical · Test: Marke im Strom; Test: Der Basisordner wechselt ohne Fenster, der Zuhörer erfährt ihn · manual
  - Beleg: test · tests/unit/main/app/board-parity.test.ts (Marke), tests/unit/main/workflow/watch.test.ts (Basisordner ohne Fenster) · c55c04cf

## Comments

- 2026-12-25 (Art-Director, WB67-WORKTREES): Das Kriterium zu den Worktrees ohne Fenster kommt aus 67. Heute füllen nur Fenster die Liste der Worktrees (`viewsOf` in `src/main/git/worktree-watch.ts`).
- 2026-12-25 (Einordnung von #284): Letztes Kriterium neu. Der Dienst der Releases beobachtet `<Basisordner>/releases/plan/` und hört einen Wechsel des Basisordners nur über den Stand eines Fensters. [releases/14](../../releases/issues/14-releases-lesen-im-katalog.md) wartet darum auf dieses Ticket. Die sechs Zeilen der Releases gehören nicht in diese Gruppe.
- 2026-12-26, beim Bau, die Einordnung je Eintrag am Dienst geprüft: Wirkung und Stufe stimmen für alle zehn. Die Kennungen und die drei Abweichungen (lokale Vorlagen nur für den Besitzer, `projectMap.hide` als Abmelden, Antwort des Fensters behält ihre Form) stehen im Nachtrag „Umzug der Gruppe B1“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md).
- 2026-12-26, beim Bau, Festlegungen:
  - **Der Grund heißt `too-large`, nicht `tooLarge`.** Der Katalog schreibt Gründe mit Bindestrich. Das Fenster behält `tooLarge`.
  - **Das Fenster bekommt ein Board jeder Größe.** Die Obergrenze einer Antwort (4 MiB) gilt nur für andere Aufrufer; sie bekommen `reply-too-large` und lesen je Feature. Dieses Repository liegt darüber.
  - **Liegt der Basisordner in Minimaps Datenordner**, nennen `board.watch` und `board.watch-config` ihn anderen als dem Besitzer nicht (`root` ist leer).
  - **`board.show` und `board.create-ticket` sagen ohne Fenster `worktreesKnown: true`**, denn die Umgebung beobachtet ihre Worktrees jetzt selbst. Je Umgebung gibt es dafür einen Beobachter statt einen je Fenster; der Test dazu erwartet das jetzt.
  - **Nach jedem Schreiben erfährt es die Umgebung**, einmal, auch ohne Fenster. Vorher erfuhr es jedes offene Fenster einzeln.
- 2026-12-26, beim Bau, Grenzen:
  - Ein Agent beobachtet den Basisordner aus der Konfiguration des Besitzers. Liest er selbst eine andere, weil `.minimap/workflow.json` für ihn zu ist, kommt eine Änderung dort erst mit dem nächsten Anlass.
  - Ist die Umgebung nicht offen, lebt ein Dienst nur für den Aufruf: Jeder solche Aufruf der CLI sieht einmal mit Git nach den Worktrees.
  - `board.watch.onSnapshot` je Verbindung gibt es weiter für die Läufe der Workflows und die unabhängige Prüfung. Ohne Fenster und ohne `minimap autopilot` meldet es nichts.
- 2026-12-26, beim Bau: Das Kriterium „Vor dem Bau …“ bleibt offen. Geprüft ist jeder Eintrag, aber während des Baus, nicht davor. E2E lief für 71 noch nicht.
- 2026-12-26 (unabhängige Gegenprüfung, drei Befunde behoben):
  - `board.feature-plans` antwortete ohne Fenster mit der Fassung im Hauptordner, weil es den ersten Blick auf die Worktrees nicht abwartete. Die Ströme warteten nicht. Seit der Prüfung der Leitung wartet auch der Strom des Boards; nur ein Fenster bekommt seinen ersten Stand sofort und danach den berichtigten.
  - `board.watch-map` und `board.watch-config` nannten auch anderen als dem Besitzer einen Worktree und den Ort der Worktrees in Minimaps Datenordner. Der Worktree fehlt jetzt, der Ort ist leer wie `root`.
  - Was sich an Konfiguration oder Vorlagen zwischen dem ersten Lesen und der Bereitschaft des Wächters änderte, ging verloren. Jetzt liest der Strom bei `ready` nach.
- 2026-12-26, Prüfung der Leitung (`74d723a5`), Testlücke geschlossen: `tests/unit/main/workflow/board-tickets.test.ts` hält das Warten auf die Worktrees beim Lesen, Anlegen und Ändern.
