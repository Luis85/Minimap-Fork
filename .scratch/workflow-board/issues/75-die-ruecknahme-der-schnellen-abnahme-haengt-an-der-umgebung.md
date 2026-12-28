---
stage: verify
---

# 75: Die Rücknahme der schnellen Abnahme hängt an der Umgebung, nicht an der Verbindung

**What to build:** Das Token, mit dem eine schnelle Abnahme zurückgenommen wird, führt ein Dienst der Umgebung; heute hält es eine `WeakMap` je Verbindung eines Fensters (`src/main/ipc/routes/quick-accept.ts`).

**Type:** task

**Blocked by:** agenten-zugriff/54

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 107, 124

**Anforderungen:** A2, A4

Erhebung: [Board und Workflows](../../architecture/research/einordnung/a-board-workflows.md), „Tiefe Bindung an ein Fenster“ (3). Heute gilt „genau eine Rücknahme je Fenster“ (`src/main/workflow/quick-accept.ts`). Die Operationen dazu stehen in 82 (`undoQuick`) und 86 (`quickAccept`).

## Abnahmekriterien

- [x] Der Dienst der Umgebung führt die Rücknahmen nach Token, jede mit ihrer Frist von 15 Sekunden. Abnahme und Rücknahme nehmen keine Verbindung eines Fensters mehr entgegen.
  - Prüfung: standard · Unit-Test des Dienstes; Test: kein Parameter vom Typ `Connection` · manual
  - Beleg: test · `take-backs.test.ts`, `quick-acceptance.test.ts` (`tests/unit/main/workflow/`) bestanden; keine `Connection` in der Schnittstelle · ccd8cab4
- [x] Eine Rücknahme mit gültigem Token stellt den Text des Tickets von vor der Abnahme wieder her, auch wenn die Verbindung, die abnahm, inzwischen geschlossen ist. Nach der Frist, mit unbekanntem Token oder für eine andere Umgebung antwortet sie mit `expired`.
  - Prüfung: critical · Test je Fall; Test mit geschlossenem Fenster innerhalb der Frist · manual
  - Beleg: test · `quick-acceptance.test.ts` (Dienst und Zusammenbau): Text zurück nach geschlossenem Fenster, sonst `expired` · ccd8cab4
- [x] Zwei Abnahmen aus zwei Fenstern derselben Umgebung bleiben innerhalb ihrer Frist beide zurücknehmbar; ein Token gilt genau einmal.
  - Prüfung: standard · Test mit zwei Abnahmen und drei Rücknahmen · manual
  - Beleg: test · `quick-acceptance.test.ts`: zwei Abnahmen, drei Rücknahmen · ccd8cab4
- [x] Hat sich das Ticket seit der Abnahme geändert oder gilt inzwischen eine andere Fassung (Worktree), antwortet die Rücknahme wie heute mit `changed` und überschreibt nichts.
  - Prüfung: critical · Test mit einer Änderung zwischen Abnahme und Rücknahme · manual
  - Beleg: test · `quick-acceptance.test.ts`: `changed` nach Änderung und bei anderer Fassung · ccd8cab4
- [x] Der Vorzustand eines Tickets verlässt den Kern nie; nach dem Ende der Umgebung hält der Dienst kein Token und keinen Vorzustand mehr.
  - Prüfung: standard · Test: Antwort ohne Text des Tickets; Umgebung schließen, Speicher des Dienstes leer · manual
  - Beleg: test · `quick-acceptance.test.ts` (`tests/unit/main/app/`): nach dem Ende der Umgebung hält der Dienst nichts · ccd8cab4
- [x] Die Routen `workflow.quickAccept` und `workflow.undoQuick` rufen den Dienst; Abnahme und „Rückgängig“ im Fenster arbeiten unverändert.
  - Prüfung: standard · Bestehende Tests der Route und der Prüfansicht laufen · manual
  - Beleg: test · `tests/unit/main/ipc/routes/quick-accept.test.ts` bestanden · ccd8cab4

## Comments

- 2026-12-26: Ist die Umgebung nicht offen, lebt der Dienst nur für den laufenden Aufruf, und das Token ist danach `expired`; das ist so entschieden und steht auch im [Rezept](../../../docs/howto/neue-operation-der-agenten-api.md).
- 2026-12-26: Abweichung im Fenster: Auch ein anderes Fenster derselben Umgebung kann mit dem Token zurücknehmen (Kriterium 2 und 3); vorher bekam es `expired`. Das Token verlässt das Fenster, das abnahm, nicht, darum ändert sich an der Oberfläche nichts. Der Test der Route prüft `expired` jetzt mit einem Fenster einer anderen Umgebung. Ein gescheiterter Versuch verbraucht das Token.
